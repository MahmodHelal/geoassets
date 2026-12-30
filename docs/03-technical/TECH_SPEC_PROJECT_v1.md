# GeoAssets — Project-Level Technical Specification v1

> **Status:** v1, **approved by the BO on 2026-12-16 (DEC-90)**, with the item answers DEC-75–DEC-88 applied. Implementation starts only after the peer review and the BO's go (DEC-93).
> **Sources:** the approved [Business Analysis v1.0](../01-business/BUSINESS_ANALYSIS_v1.md) (F-xx, AC-xx, BRL-xx, NFR-xx), the [Design Spec v1](../02-design/DESIGN_SPEC_v1.md) (D-xx), the [decisions log](../decisions-log.md) and the [ADRs](adr/). This document adds no business rule; where it proposes a value the BO must approve, it says so (§16).
> **Three levels (DEC-74):** this file = project level (shared by every feature) → [FEATURE_DESIGN_v1.md](FEATURE_DESIGN_v1.md) = feature level → [TASKS_v1.md](TASKS_v1.md) = task level. Lower levels link here instead of repeating it. Plan and measurement: [EXECUTION_PLAN_v1.md](EXECUTION_PLAN_v1.md).

## Contents
1. Architecture · 2. Technology · 3. Repository layout · 4. Data model · 5. API contract · 6. Security · 7. GIS · 8. Language, dates and digits · 9. Errors and UI states · 10. Logs · 11. Performance · 12. Test strategy · 13. CI, configuration and run · 14. Backup and restore · 15. Coding standards · 16. Items for the BO's approval · 17. Constitution check · 18. Traceability

---

## 1. Architecture

Modular monolith (ADR-001): a browser single-page app, one API process, one PostgreSQL + PostGIS database, photo files on a volume.

```mermaid
flowchart LR
  subgraph Browser["Browser (phone / desktop)"]
    WEB["Web app<br/>React + Leaflet"]
  end
  subgraph App["app container (Node.js LTS)"]
    API["Fastify API<br/>auth · users · categories · assets · dashboard · geo · files"]
    STATIC["Built web files"]
  end
  DB[("PostgreSQL 17 + PostGIS 3.5<br/>users · sessions · categories · assets · boundary")]
  VOL[("photos volume")]
  TILES["Tile provider<br/>OpenStreetMap"]
  WEB -- "HTTPS/HTTP JSON + cookie" --> API
  API --> DB
  API --> VOL
  WEB -- "tile images only (no asset data)" --> TILES
  STATIC -.served by.-> API
```

**API modules** (`apps/api/src/modules/<name>`), each with `routes.ts` (HTTP, schemas, role), `service.ts` (rules), `repo.ts` (SQL):

| Module | Owns | Features |
|---|---|---|
| auth | sign-in/out, sessions, throttling, `requireRole` hook | F-01 |
| users | accounts, roles, activation, password reset, last-admin and self guards | F-02 |
| categories | categories, in-use guard | F-03 |
| geo | boundary check, nearby query (only place with PostGIS calls besides list) | F-04–F-06, F-14 |
| assets | create, read, list/search, update, soft delete, idempotency, versions | F-04–F-11 |
| files | photo validation, re-encoding, storage, streaming | F-04, F-06, F-11, F-15 |
| dashboard | counts | F-12 |
| platform | config, logging, error model, health, OpenAPI | all |

**Request path:** cookie → `auth` hook loads session + user (refuses inactive) → route's declared role checked → Zod validation → service (rules, transaction) → repo → response. Every route declares its role in one place; a route without a declared role fails at start-up (§6.1).

## 2. Technology

| Concern | Choice | ADR |
|---|---|---|
| Style | Modular monolith, SPA + REST API | [ADR-001](adr/ADR-001-architecture.md) |
| Web | React 19, TypeScript, Vite, React Router, TanStack Query/Virtual, React Hook Form, react-i18next, CSS Modules on design tokens | [ADR-002](adr/ADR-002-frontend.md) |
| API | Node.js 24 LTS, TypeScript, Fastify 5, Zod (shared), Kysely, pino | [ADR-003](adr/ADR-003-backend.md) |
| Database | PostgreSQL 17 + PostGIS 3.5 | [ADR-004](adr/ADR-004-database.md) |
| Coordinates | WGS84 exchange, `geography(Point,4326)`, ellipsoidal metres | [ADR-005](adr/ADR-005-crs-and-distance.md) |
| Boundary | geoBoundaries SAU land + Marine Regions territorial sea, `ST_Covers` | [ADR-006](adr/ADR-006-kingdom-boundary.md) |
| Map | Leaflet + markercluster; OpenStreetMap tiles | [ADR-007](adr/ADR-007-map-and-basemap.md) |
| Auth | Server sessions, Argon2id | [ADR-008](adr/ADR-008-auth-and-session.md) |
| Saving safely | Versions, idempotency keys, acknowledged nearby list | [ADR-009](adr/ADR-009-concurrency-and-retry.md) |
| Search, dates, numbers | Normalized column, Riyadh day bounds, sequence numbers | [ADR-010](adr/ADR-010-search-and-dates.md) |
| Photos | Content check, re-encode, local volume | [ADR-011](adr/ADR-011-photos.md) |
| Delivery, CI, backup | Docker Compose (+ Caddy HTTPS profile for phones), GitHub Actions, `pg_dump` | [ADR-012](adr/ADR-012-delivery-ci-backup.md) |
| Tests | Vitest, Fastify `inject`, Playwright (+ axe-core), Postman CLI, GeographicLib (oracle), autocannon | §12 |

Every dependency is open source and free; no paid service (BRL-22). New dependencies beyond this table need a line in the task's PR explaining why.

## 3. Repository layout

```
apps/
  api/        src/{modules/<name>/{routes,service,repo}.ts, platform/, db/{migrations,seed}/, cli/}  test/
  web/        src/{app/, features/<name>/, shared/{api,i18n,ui,format,map}/}  e2e/
packages/
  shared/     src/{schemas/, enums.ts, normalizeArabic.ts, errors.ts, limits.ts}
data/boundary/   land, internal-waters and 12 NM GeoJSON files + SOURCE.md (licence, URL, date, hash)
scripts/         backup, restore, seed-synthetic, perf
docker-compose.yml · Dockerfile · .env.example · package.json (npm workspaces)
```

## 4. Data model

PostgreSQL schema (migration `001_init` in T-02). Types are exact; names are final.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TYPE user_role    AS ENUM ('admin', 'viewer');
CREATE TYPE asset_status AS ENUM ('good', 'needs_maintenance', 'out_of_service');

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username      varchar(30)  NOT NULL CHECK (username ~ '^[A-Za-z0-9._-]{3,30}$'),
  full_name     varchar(100) NOT NULL CHECK (length(btrim(full_name)) > 0),
  role          user_role    NOT NULL,
  is_active     boolean      NOT NULL DEFAULT true,
  password_hash text         NOT NULL,
  version       integer      NOT NULL DEFAULT 1,
  created_at    timestamptz  NOT NULL DEFAULT now(),
  updated_at    timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_username_ci ON users (lower(username));            -- BRL-23

CREATE TABLE sessions (
  token_hash    bytea PRIMARY KEY,                                            -- SHA-256 of the cookie token
  user_id       uuid NOT NULL REFERENCES users(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NOT NULL DEFAULT now(),
  expires_at    timestamptz NOT NULL                                          -- absolute limit (ADR-008)
);
CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE login_failures (                                                -- throttling (ADR-008)
  id bigserial PRIMARY KEY, username_ci varchar(30) NOT NULL, ip inet, failed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_failures_user_time ON login_failures (username_ci, failed_at);

CREATE TABLE categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar    varchar(100) NOT NULL UNIQUE CHECK (length(name_ar) > 0),         -- BRL-15 (trimmed by the API); 100 = DEC-87
  name_en    varchar(100) NOT NULL UNIQUE CHECK (length(name_en) > 0),
  version    integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE asset_number_seq START 1;                                    -- ADR-010, BRL-06
CREATE TABLE assets (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number            bigint NOT NULL UNIQUE DEFAULT nextval('asset_number_seq'),
  name              varchar(100) NOT NULL CHECK (length(btrim(name)) > 0),     -- BRL-07
  name_search       varchar(200) NOT NULL,                                     -- normalized copy (ADR-010)
  category_id       uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT, -- BRL-16
  status            asset_status NOT NULL,                                     -- BRL-10
  location          geography(Point, 4326) NOT NULL,                           -- ADR-005
  notes             varchar(1000),                                             -- BRL-07
  photo_key         varchar(64),                                               -- file name in the photos volume
  photo_type        varchar(10) CHECK (photo_type IN ('image/jpeg','image/png')),
  registered_at     timestamptz NOT NULL DEFAULT now(),                        -- BRL-09, never updated
  updated_at        timestamptz NOT NULL DEFAULT now(),
  version           integer NOT NULL DEFAULT 1,                                -- BRL-21
  deleted_at        timestamptz,                                               -- BRL-14 soft delete
  create_request_id uuid NOT NULL UNIQUE                                       -- BRL-20 idempotency key
);
CREATE INDEX assets_location_active ON assets USING gist (location) WHERE deleted_at IS NULL;
CREATE INDEX assets_filter_active   ON assets (category_id, status, registered_at) WHERE deleted_at IS NULL;

CREATE TABLE boundary (                                                      -- ADR-006
  id serial PRIMARY KEY, name varchar(50) NOT NULL UNIQUE, geog geography(MultiPolygon, 4326) NOT NULL,
  source text NOT NULL, loaded_at timestamptz NOT NULL DEFAULT now()
);
```

**Rules the schema guarantees** (the API also checks them first, to return clear errors): unique username ignoring case, unique category names, a category in use cannot be deleted (foreign key covers deleted assets too, BRL-16), unique and never-reused asset numbers, one asset per idempotency key, required fields and lengths. **Rules only the API enforces:** role permissions, self and last-admin guards, boundary, nearby warning, photo content, password policy. There is no history table (BRL-19); security events go to the log (§10).

## 5. API contract

Base path `/api`. Exact request and response objects are in §5.3. JSON in UTF-8 except photo upload (multipart) and photo download (image). The OpenAPI 3.1 document is generated from the shared Zod schemas at `/api/docs/openapi.json` (T-04); this section is the contract it must match.

### 5.1 Conventions
- Coordinates are always the named fields `latitude` and `longitude` (decimal degrees, WGS84).
- Dates in responses: `registeredAt` as ISO 8601 UTC (`2026-12-15T07:30:00Z`); the web app formats them in Riyadh time. Date filters `from`/`to` are calendar dates `YYYY-MM-DD` meaning Riyadh days (ADR-010).
- Status values: `good`, `needs_maintenance`, `out_of_service`. Roles: `admin`, `viewer`.
- Optimistic versions: writes to an existing record send `version`; responses include the new `version`.
- Errors use RFC 9457 `application/problem+json`: `{ "type", "title", "status", "code", "errors": [{ "field", "code", "params" }], ... }`. `code` is a stable machine value; the web app turns codes into Arabic or English text. No error text is shown to users from the server.

### 5.2 Endpoints

| Method and path | Role | Request | Success | Errors (code) | F / AC |
|---|---|---|---|---|---|
| `POST /api/auth/login` | none | `{username, password}` | `200 {user}` + cookie | 401 `invalid_credentials`, 403 `account_inactive`, 429 `too_many_attempts`, 422 `validation` | F-01 AC-01.2–01.4, 01.6 |
| `POST /api/auth/logout` | any signed in | — | `204`, cookie cleared | 401 `unauthenticated` | AC-01.5 |
| `GET /api/auth/me` | any signed in | — | `200 {id, username, fullName, role}` | 401 | F-01 |
| `GET /api/users` | admin | — | `200 [{id, username, fullName, role, isActive, version}]` | 401, 403 `forbidden` | F-02 |
| `POST /api/users` | admin | `{username, fullName, role, password}` | `201 {user}` | 409 `username_taken`, 422 `validation` | AC-02.1, 02.9 |
| `PATCH /api/users/{id}` | admin | `{fullName?, role?, isActive?, version}` | `200 {user}` | 409 `version_conflict`, 422 `self_change_forbidden`, 422 `last_admin`, 404 | AC-02.2, 02.4, 02.5 |
| `POST /api/users/{id}/password` | admin, not self | `{password}` | `204` (ends that user's sessions) | 422 `self_change_forbidden`, 422 `validation`, 404 | AC-02.3 |
| `GET /api/categories` | any signed in | — | `200 [{id, nameAr, nameEn, activeAssetCount, inUse, version}]` | 401 | F-03, F-10 |
| `POST /api/categories` | admin | `{nameAr, nameEn}` | `201 {category}` | 409 `name_ar_taken` / `name_en_taken`, 422 | AC-03.1–03.3 |
| `PATCH /api/categories/{id}` | admin | `{nameAr, nameEn, version}` | `200 {category}` | 409 as above, 409 `version_conflict`, 404 | AC-03.3, 03.6 |
| `DELETE /api/categories/{id}` | admin | — | `204` | 409 `category_in_use`, 404 | AC-03.4, 03.5 |
| `GET /api/assets` | any signed in | query `q?, categoryId?, status?, from?, to?` | `200 {total, items:[{id, number, name, categoryId, status, latitude, longitude, registeredAt}]}` — all matching active assets, ordered by number descending | 422 `invalid_date_range`, 401 | F-08–F-10, AC-10.1–10.7 |
| `GET /api/assets/{id}` | any signed in | — | `200 {id, number, name, categoryId, status, latitude, longitude, notes, hasPhoto, registeredAt, version}` | 404 (also for deleted) | F-11 |
| `GET /api/assets/{id}/photo` | any signed in | — | `200 image/jpeg|png`, `Cache-Control: private, no-store` | 404 | AC-11.1 |
| `POST /api/assets` | admin | multipart: `data` = JSON `{name, categoryId, status, latitude, longitude, notes?, acknowledgedNearbyIds?}`, `photo?`; header `Idempotency-Key: <uuid>` | `201 {asset}`; `200 {asset}` when the key was already used | 400 `validation` (missing or malformed key), 410 `asset_deleted` (key of a deleted asset, no data), 409 `nearby_assets {nearby:[{id, number, name, status, distanceM}]}`, 422 `outside_boundary`, 422 `validation`, 413 `photo_too_large`, 415 `photo_type` | F-04, F-05, AC-04.x, AC-05.x |
| `PATCH /api/assets/{id}` | admin | multipart: `data` = JSON `{name?, categoryId?, status?, latitude?, longitude?, notes?, removePhoto?, acknowledgedNearbyIds?, version}`, `photo?` | `200 {asset}` | 409 `version_conflict {current}`, 409 `nearby_assets`, 422/413/415 as above, 404 | F-06, AC-06.x, AC-05.6–05.7 |
| `DELETE /api/assets/{id}` | admin | — | `204` | 404 | F-07 |
| `GET /api/dashboard` | any signed in | — | `200 {total, byCategory:[{categoryId, count}], byStatus:[{status, count}]}` (all categories and statuses, zeros included) | 401 | F-12 |
| `GET /api/health` | none | — | `200 {status:"ok", db:"ok"}` (no data) | 503 | NFR-12 |

Validation details per field are in the shared schemas (`packages/shared/src/schemas`) and mirror BA §4: name 1–100 after trimming, notes ≤ 1,000, username regex `^[A-Za-z0-9._-]{3,30}$`, full name 1–100, category names 1–100 after trimming, password per §16. Lengths count Unicode characters (code points), so Arabic and English count the same.

### 5.3 Objects and update rules

| Object | Fields (JSON types) | Used by |
|---|---|---|
| `Me` / `User` | `id` string(uuid), `username` string, `fullName` string, `role` "admin"\|"viewer", `isActive` boolean, `version` integer — never the password hash | auth, users |
| `Category` | `id` string(uuid), `nameAr` string, `nameEn` string, `activeAssetCount` integer, `inUse` boolean, `version` integer | categories |
| `AssetSummary` | `id` string(uuid), `number` integer, `name` string, `categoryId` string(uuid), `status` enum, `latitude` number, `longitude` number, `registeredAt` string(date-time) | `GET /api/assets` items |
| `AssetDetail` | `AssetSummary` + `notes` string\|null, `hasPhoto` boolean, `version` integer | `GET /api/assets/{id}`, create and update responses (`{asset}`) |
| `NearbyAsset` | `id`, `number` integer, `name`, `status`, `distanceM` number (metres, unrounded) | `409 nearby_assets` |

`number` is a JSON integer: PostgreSQL `bigint` values are converted with a check that they are below 2^53 (they will never approach it). Responses are built only from these field lists (no spreading database rows).

**Asset update (`PATCH`) rules:** omitted field = unchanged. `name`, `categoryId`, `status` cannot be `null`. `latitude` and `longitude` must be sent together (one alone → `422 location_incomplete`). `notes: null` or `""` clears the notes. `photo` and `removePhoto: true` in the same request → `422 photo_conflict`. `version` is required.

**Upload limits:** the photo part is limited to 5,242,880 bytes (`fileSize`, → `413 photo_too_large`); the whole request to 6 MB (multipart framing + JSON). The exact-limit photo is tested through the full HTTP upload.

**Nearby check runs** on create, and on update only when `latitude`, `longitude` or `categoryId` change (AC-05.6, AC-05.7). **Boundary check runs** on create and when the location changes (BRL-11). Order on save: schema validation → boundary → nearby → photo processing → transaction.

## 6. Security

### 6.1 Authorization model
- Default deny: the `auth` hook runs on every `/api/*` route except `POST /api/auth/login` and `GET /api/health`. Each route declares `config.role` (`'any'` or `'admin'`); start-up fails if a route has none.
- Role is read from the `users` row on every request (BRL-23, ADR-008). Inactive user → `401`, session deleted.
- An **authorization matrix test** is generated from the route table: every route × {no session, viewer, admin} → expected 401/403/2xx (BRL-01, AC-02.7, AC-03.7, AC-06.6, AC-07.4).

### 6.2 Threat model (compact STRIDE)

| Threat | Where | Control | Test |
|---|---|---|---|
| Spoofing: password guessing | `/auth/login` | Argon2id, per-user block and a high per-IP failure limit (shared office IPs, DEC-78), generic message | Throttle test; log entries |
| Spoofing: stolen session cookie | browser, network | HttpOnly, SameSite=Strict, Secure (HTTPS for any non-localhost access, ADR-012), idle + absolute expiry, hashed tokens in DB | Cookie flags test; expiry test |
| Tampering: Viewer calls admin API directly | all write routes | Server-side role check per route | Authorization matrix |
| Tampering: cross-site request | write routes | SameSite=Strict + `Origin` check | Request with foreign `Origin` → 403 |
| Tampering: SQL injection | repos | Parameterized queries only (Kysely); `LIKE` input escaped | Search with `%`, `_`, `'` |
| Tampering: malicious upload | photo | Size limit, magic-byte check, re-encode with sharp, random file names, no user path | Fake extension, polyglot, 5 MB + 1 byte |
| Repudiation | admin actions | Security log with actor, action, target, time (NFR-08) | Log review |
| Information disclosure: data without sign-in | all reads, photos | Default deny, photos via API only, `no-store` | Anonymous requests → 401 |
| Information disclosure: asset data to third parties | map | Only tile coordinates go to tile servers; no analytics | Network review in E2E |
| Information disclosure: secrets | repo, logs | No secrets committed, except the local database password (DEC-96); env vars; logs redact `password`, cookies | GitHub secret scanning and push protection (repository setting; known key formats only), pattern search at the release check; not a CI step. Log check |
| Denial of service | login, upload, list | Rate limit on login; photo file limit 5,242,880 bytes and whole request limit 6 MB; list limited to active assets | Perf test (T-26) |
| Elevation: self role change / last admin | users | Guards in service + tests | AC-02.4, AC-02.5 |
| XSS via asset names/notes | web, map markers | React escaping; no `dangerouslySetInnerHTML`; Leaflet markers built with DOM APIs, never HTML strings with data (ADR-007); CSP `default-src 'self'` + tile hosts | Names with `<script>`, quotes and `" onmouseover=` render as text in list, details, markers and aria-labels |

### 6.3 Selected OWASP ASVS requirements (version 4.0.3, level 1)

| Requirement | How | Task / test |
|---|---|---|
| V2.1.1 passwords ≥ 12 characters | Policy 12–128 (§16 item 4) | T-03, T-05 |
| V2.1.2 passwords up to 128 allowed | Max 128 | T-03 |
| V2.2.1 anti-automation | Per-username block + per-IP failure limit | T-05 |
| V2.4.1 password hashing | Argon2id | T-05 |
| V3.2.1 new session token at sign-in | Random 32-byte token per login | T-05 |
| V3.3.1 logout invalidates the session | Session row deleted | T-05 |
| V3.3.2 idle / absolute timeout | 60 min / 12 h (§16 item 4) | T-05 |
| V3.4.1–3.4.3 cookie `Secure`, `HttpOnly`, `SameSite` | ADR-008 | T-05 |
| V4.1.1, 4.1.3, 4.1.5 server-side access control, least privilege, deny by default | §6.1 + matrix | T-05, T-06 |
| V5.1.3 server-side input validation | Shared Zod schemas | T-03, T-04 |
| V5.3.4 parameterized queries | Kysely, escaped `LIKE` | T-12 |
| V7.1.1 no credentials or tokens in logs | pino redaction | T-04 |
| V12.1.1 upload size limit | 5,242,880 bytes per photo | T-11 |
| V12.2.1 content type by content | Magic bytes + re-encode | T-11 |
| V14.4.3 CSP · V14.4.4 `nosniff` · V14.4.5 HSTS (HTTPS profile) · V14.4.7 `frame-ancestors 'none'` | helmet / Caddy | T-04, T-27 |

**Excluded, with reason:** V2.1.7 (check against breached passwords) — it needs an external service or a large downloaded list; passwords are set by Administrators for 50 accounts; BRL-22 avoids external services. Listed in §16 item 4 so the BO sees it.

## 7. GIS

Summary of ADR-005 and ADR-006:
- Exchange WGS84 with named `latitude`/`longitude`; storage `geography(Point,4326)`; distance on the WGS84 ellipsoid in metres; no transformation step.
- Validation order: numeric and in range → inside `boundary` (`ST_Covers`, land + territorial sea) → nearby (`ST_DWithin(location, p, 10)`, same category, active, not self).
- The map is never mirrored in RTL; coordinates are displayed left-to-right with 6 decimals in details (display only; stored values unchanged).
- GPS (F-14): the browser Geolocation API with `enableHighAccuracy: true`, timeout 15 s; accuracy shown as information only (DEC-32); permission denied, timeout or unavailable → message and manual placement (AC-14.3).

## 8. Language, dates and digits

- Strings in `apps/web/src/shared/i18n/{ar,en}.json`; Arabic default; the choice is saved in `localStorage` key `ga.lang` (AC-13.2). `<html lang dir>` switches together.
- All dates via `formatDate(iso)` → `Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Riyadh', day:'2-digit', month:'2-digit', year:'numeric'})` → DD/MM/YYYY with Latin digits in both languages (DEC-23, DEC-57). Numbers via `Intl.NumberFormat('en-US')`.
- Category names shown in the interface language; asset names and notes as entered, inside `dir="auto"` / `<bdi>` (D-xx bilingual rules).
- Error codes from the API map to strings in both languages; an unknown code shows a generic message plus the code.

## 9. Errors and UI states

| Situation | API | Web behaviour (D-12) |
|---|---|---|
| Field invalid | 422 with `errors[]` | Message under each field, focus on the first, input kept |
| Network failure / 5xx on save | — / 5xx | "Not saved — try again", input kept, retry uses the same idempotency key (ADR-009) |
| Nearby assets | 409 `nearby_assets` | D-07 inline panel; Back keeps input; "Save anyway" resends with the acknowledged ids |
| Version conflict | 409 `version_conflict` | Notice with "Show current data"; the user's input is not discarded silently |
| Session ended / deactivated | 401 | Return to sign-in with a message; after sign-in, back to the same screen |
| Forbidden | 403 | "You do not have permission" (should not happen through the UI) |
| Loading | — | Skeletons for list and dashboard; map shows a loading state |
| Empty | 200 with 0 items | Empty states that teach (D-12) |

## 10. Logs

pino JSON lines to stdout (Docker collects them) with `time`, `level`, `reqId`, `userId`, `route`, `status`, `ms`. Security events (ADR-008 list) use `event` = `auth.login_succeeded`, `auth.login_failed`, `auth.blocked`, `auth.logout`, `user.created`, `user.updated`, `user.role_changed`, `user.activated`, `user.deactivated`, `user.password_reset`, `access.denied`, `admin_cli.used`, with actor and target ids, never passwords, tokens or photo content. No business audit trail (DEC-25). Proposed retention: whatever the host keeps; for local delivery Docker's default rotation (10 MB × 3 files) is configured.

## 11. Performance (NFR-01, NFR-02)

**Load model:** 10,000 active assets across 8 categories and 3 statuses, 50 accounts (DEC-42); 5 concurrent active users as a realistic peak for 50 accounts (not 50 concurrent, DEC-42).

**Conditions (documented in the report):** local Docker on the reference laptop (CPU, RAM and OS recorded), production build, Chrome latest, cache cleared, network unthrottled plus one run with Chrome "Fast 4G" throttling for the phone case. Tiles served by a local blank tile server.

| Measure | Target | Method |
|---|---|---|
| Page load (sign-in, assets map+list, dashboard) | ≤ 3 s to usable (markers/list rendered) | Playwright: navigation start → app's `data-ready` attribute; 10 runs, report median and worst |
| Search / filter response | ≤ 2 s from input to updated list and map | Playwright: type/select → list count updated; 20 runs over mixed queries |
| API `GET /api/assets` (full set) | p95 ≤ 1 s at 5 concurrent users | autocannon, 60 s |
| Save asset with 5 MB photo | informational | Playwright timing |

**Growth (DEC-84):** these conditions are the first test scenario, not the system's maximum. The design avoids limits that would block growth without building scaling now: filtering and search run in the database (GiST index on location, B-tree on category, status and date, normalized name column), the API returns only the fields the map and list need, the list is virtualized and the map clusters markers. The report states where the next limit is expected (for example, very large result sets would need server-side paging or tiling, ADR-007).

## 12. Test strategy

| Level | Tool | Scope | Oracle / data |
|---|---|---|---|
| Unit | Vitest | shared schemas, Arabic normalization, date bounds, formatting, services with fakes | Examples from BA §14 and ADR-010 |
| API integration | Vitest + Fastify `inject` + real PostGIS (Docker / CI service) | every endpoint: success, validation, permissions, conflicts, idempotency | Truncate-and-seed per test file |
| Authorization matrix | Vitest, generated from the route table | every route × anonymous / viewer / admin | Expected codes table |
| GIS | Vitest + GeographicLib (`geographiclib-geodesic`) | 9.99 / 10.00 / 10.01 m, same point, other category, deleted neighbour, self-exclusion, move; boundary inside/outside/near coast and border; axis order; precision round-trip | Expected values computed by GeographicLib, never by the app |
| E2E | Playwright (+ `@axe-core/playwright`) | BF-01–BF-06, both languages, phone (390×844) and desktop (1366×768), keyboard paths, axe "serious/critical" = 0 | Synthetic seed (T-23) |
| API collection | Postman CLI (Phase 05) | Contract and negative cases from §5.2 | OpenAPI document |
| Performance | Playwright + autocannon | §11 | 10k seed |
| Backup | script | backup → wipe → restore → data and photos equal | Checksums |

Tests are written before code in each task (constitution V). Test cases get `TC-xx` IDs in Phase 05; Phase 04 tests reference the AC they cover in their names (for example `AC-05.2 no warning beyond 10 m`). Real-browser coverage (Chrome, Edge, Firefox, Safari) is executed and reported in Phase 05 only for browsers actually run (DEC-58).

## 13. CI, configuration and run

- **Run:** `docker compose up --build` → `http://localhost:8080`; first Administrator: `docker compose exec app npm run admin:create`. Synthetic data: `npm run seed:synthetic -- --assets 10000` (T-24).
- **Config (env):** `DATABASE_URL`, `PORT`, `APP_ORIGIN`, `PHOTO_DIR`, `SESSION_IDLE_MIN`, `SESSION_MAX_HOURS`, `MAP_TILE_URL`, `MAP_TILE_ATTRIBUTION`, optional `MAP_TILE_KEY`, optional `TRUST_PROXY` (addresses whose `X-Forwarded-For` is believed; Compose sets it for Caddy, B-39). `.env.example` has names and safe defaults, no secrets.
- **CI:** ADR-012. Branch per task `task/T-xx-<slug>`, one PR per task, PR template lists the task, F/AC covered, tests run, evidence. Main stays green.

## 14. Backup and restore (NFR-13, DEC-59)

`scripts/backup.sh|ps1`: stops `app`, `pg_dump -Fc` of the database, copy of the photos volume and a manifest (`photo_key` → SHA-256) into `backups/<date-time>/`, then starts `app` (ADR-012). The restore drill checks that every `photo_key` resolves to a file with the manifest checksum. `scripts/restore`: into an empty database and volume; it refuses any other system, and empties it again if a step fails. Proposed retention for local use: keep the last 7. No RPO/RTO is claimed (DEC-59). A restore drill is evidence in T-27.

## 15. Coding standards

- TypeScript `strict`; ESLint (typescript-eslint recommended + react-hooks) and Prettier; no `any` without a comment saying why.
- Modules depend downward only: routes → service → repo; the web app talks to the API only through `shared/api` functions generated from the shared types.
- Business rules live in API services and the shared package — never only in the web app.
- Names: English; IDs of rules in comments only where the code enforces a BRL (for example `// BRL-12`).
- Every PR: tests first (a failing test commit or the test listed in the PR), green CI, no new dependency without a reason line, screenshots for UI tasks in both languages.
- Small functions, no dead code, no feature flags.

## 16. Decisions approved by the BO (2026-12-16)

The engineering proposals inside approved rules, as approved with Engineering Planning (DEC-90):

| # | Item | Approved value | DEC | Where |
|---|---|---|---|---|
| 1 | Technology | As in §2 | DEC-75 | ADR-001–004, 007 |
| 2 | Kingdom boundary at sea | Land (incl. islands) + territorial sea (12 nm); beyond it refused; no extra precision work | DEC-76 | ADR-006 |
| 3 | Basemap | OpenStreetMap only; one provider, no switching | DEC-77 | ADR-007 |
| 4 | Password, sign-in failures, sessions | 12–128 chars, not equal to the username; no breached-password list (ASVS V2.1.7 excluded); 5 failures / 15 min for one username → 15 min block; at most 100 **failed** sign-ins per IP address / 15 min (shared office IPs); idle 60 min, max 12 h; reset ends sessions; deactivation and role change at the next request | DEC-78 | ADR-008 |
| 5 | First Administrator and recovery | Terminal command; password only from a hidden prompt, never in arguments, history or logs; recovery ends old sessions; logged | DEC-79 | ADR-008 |
| 6 | Concurrent edits | Second save refused with the current data; the user's input kept | DEC-80 | ADR-009, FD F-06 |
| 7 | ة / ه in search | Equal at word end, search only; not used for uniqueness | DEC-81 | ADR-010 |
| 8 | Asset number | Sequence from 1, no padding, gaps possible, never reused or edited | DEC-82 | ADR-010 |
| 9 | Photos | Metadata (incl. GPS) removed; orientation applied; quality kept | DEC-83 | ADR-011 |
| 10 | Performance test conditions | §11 — an initial scenario, not a capacity limit | DEC-84 | §11 |
| 11 | Backup | Copy, keep 7, restore drill; not a production policy | DEC-85 | §14 |
| 12 | Execution plan | [EXECUTION_PLAN_v1](EXECUTION_PLAN_v1.md), with the DEC-86 measures | DEC-86 | — |
| 13 | Category name length | Each name (Arabic, English) at most 100 characters | DEC-87 | §4, BA BRL-15 |
| 14 | Phone access | HTTPS with a local certificate trusted once; documented steps; no disabled protections | DEC-88 | ADR-012 |

## 17. Constitution check

| Principle | Result |
|---|---|
| I. No assumed business rules | Pass — every behaviour cites a BRL/AC/DEC; new values listed in §16 and approved (DEC-75–DEC-88) |
| II. Phase order | Pass — started during the design review as DEC-48 allows |
| III. Stop at the Technical Specification | Pass — approved 2026-12-16 (DEC-90); no code yet; the start waits for the peer review and the BO's go (DEC-93) |
| IV. Traceability | Pass — §5.2 and the feature and task documents link F/AC/D/T |
| V. Test-first | Pass — §12 and every task lists tests first |
| VI. Decisions have reasons | Pass — ADR-001–012 with alternatives |
| VII. Simplicity | Pass — one API, one DB, no extra services; justified dependencies only |
| VIII. GIS correctness | Pass — ADR-005/006, independent oracle |
| IX. Bilingual, accessible, mobile | Pass — §8, §9, E2E at two sizes in both languages, axe |

## 18. Traceability (NFR → section)

NFR-01, 02 → §11 · NFR-03, 04 → §12 · NFR-05 → §8 · NFR-06 → §12 (axe, keyboard), Design Spec §7 · NFR-07 → §6, ADR-008 · NFR-08 → §10 · NFR-09 → ADR-009, §9 · NFR-10 → §7, ADR-005/006 · NFR-11 → ADR-007 · NFR-12 → §13 · NFR-13 → §14 · NFR-14 → Phase 02.
