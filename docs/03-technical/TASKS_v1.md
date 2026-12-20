# GeoAssets — Task-Level Technical Specifications v1

> **Status:** v1, **approved by the BO on 2026-12-16 (DEC-90)**, with the item answers DEC-75–DEC-88 applied. Implementation started on 2026-12-20 after the peer review and the BO's go (DEC-93, DEC-94).
> **How to use:** each task is one branch `task/T-xx-<slug>`, one PR, one Codex implementation run (or Claude for small ones), reviewed by Claude and the Human Owner. A task names what to build, which shared spec to follow, the tests to write **first**, and the evidence that it is done. Shared rules are linked, not repeated: **PS** = [TECH_SPEC_PROJECT_v1.md](TECH_SPEC_PROJECT_v1.md), **FD** = [FEATURE_DESIGN_v1.md](FEATURE_DESIGN_v1.md), **DS** = [DESIGN_SPEC_v1.md](../02-design/DESIGN_SPEC_v1.md), **BA** = [BUSINESS_ANALYSIS_v1.md](../01-business/BUSINESS_ANALYSIS_v1.md).
> **Rules for the implementer:** do not add a field, endpoint, rule or dependency that is not here; if something is missing, stop and report it (constitution I). Every PR lists the AC covered, the test command output and, for UI tasks, screenshots in Arabic and English at phone and desktop size.
> **Estimates** are planning estimates, not measurements: *AI* = Codex/Claude run time, *Human* = Human Owner + Claude review time. Actuals are recorded per task (EXECUTION_PLAN §4).

## Order and dependencies

```mermaid
flowchart LR
  T01-->T02-->T04
  T01-->T03-->T04
  T04-->T05-->T06
  T05-->T07 & T08 & T14
  T02-->T09-->T10-->T11
  T08-->T11-->T12-->T13
  T03-->T15-->T16-->T17-->T18-->T19-->T20
  T12-->T17
  T13-->T18
  T14-->T21
  T16-->T21 & T22 & T23
  T08-->T22
  T07-->T23
  T12-->T24
  T19 & T21 & T22 & T23 & T24-->T25
  T17 & T21 & T24-->T26
  T25 & T26-->T27
```

| Wave | Tasks | Can run in parallel |
|---|---|---|
| 1 Foundation | T-01, T-02, T-03, T-04 | T-02 ∥ T-03 |
| 2 Server features | T-05, T-06, T-07, T-08, T-09, T-10, T-11, T-12, T-13, T-14 | T-07 ∥ T-08 ∥ T-09; T-14 after T-05 |
| 3 Web | T-15 … T-23 | T-21 ∥ T-22 ∥ T-23 after T-16 |
| 4 Quality and delivery | T-24, T-25, T-26, T-27 | T-25 ∥ T-26 |

---

## Wave 1 — Foundation

### T-01 Repository scaffold, tooling, CI skeleton
- **Links:** PS §3, §13, §15; ADR-002, ADR-003, ADR-012.
- **Depends on:** approval of Engineering Planning.
- **Build:** npm workspaces (`apps/api`, `apps/web`, `packages/shared`); TypeScript strict base config; ESLint + Prettier; Vitest in each workspace; `.nvmrc` = Node 24; `engines` field; root scripts `lint`, `typecheck`, `test`, `build`, `dev`; `.env.example` (PS §13 names); `.gitignore`/`.dockerignore`; GitHub Actions workflow `ci.yml` running lint, typecheck and unit tests with actions pinned by SHA and `permissions: contents: read`; PR template (task, F/AC, tests, evidence). Pin library versions (latest stable patch of the majors in PS §2) in `package-lock.json`.
- **Tests first:** one trivial Vitest test per workspace proving the runner works.
- **Done when:** `npm ci && npm run lint && npm run typecheck && npm test` pass locally and in CI (link to run).
- **Estimate:** AI 30 min · Human 20 min.

### T-02 Database container, migrator, initial schema
- **Links:** PS §4; ADR-004, ADR-005.
- **Depends on:** T-01.
- **Build:** `docker-compose.yml` service `db` (`postgis/postgis:17-3.5`, named volume, healthcheck); Kysely + migrator (`apps/api/src/db`); migration `001_init` = PS §4 exactly; DB types file; scripts `db:migrate`, `db:reset` (test only).
- **Tests first:** migration test: after `001_init`, tables, enums, indexes and constraints exist (query `information_schema`/`pg_indexes`); inserting a username differing only in case fails; deleting a category referenced by a deleted asset fails.
- **Done when:** `docker compose up db` + `npm run db:migrate` on an empty volume succeed; tests green.
- **Estimate:** AI 40 min · Human 25 min.

### T-03 Shared package: enums, schemas, limits, Arabic normalization, error codes
- **Links:** PS §5.1, §5.2 validation, §8; ADR-010; BRL-07, BRL-15, BRL-23, BRL-24.
- **Depends on:** T-01.
- **Build:** `enums.ts` (status, role); `limits.ts` (100 for asset and category names, 1,000, 5,242,880, username regex, password 12–128, not equal to the username); Zod schemas for login, user create/update, password reset, category create/update, asset create/update data, asset query (with `from ≤ to` refinement → `invalid_date_range`); `normalizeArabic.ts` (ADR-010 steps, including ة → ه at word end, DEC-81); `errors.ts` (all codes in PS §5.2).
- **Tests first:** BA §14 boundaries (name 100/101, notes 1,000/1,001, username 2/3/30/31, space, Arabic letter; password 11/12/128/129 characters and equal to the username); normalization examples "احمد"→"أحمد", "مبنى"→"مبني", tatweel "مـدرسة", diacritics "مَدْرَسَة", Latin case; ة/ه: "حديقه" ↔ "حديقة", "مدرسة" ↔ "مدرسه" match, ه inside a word unchanged; category names 100/101 characters in each language; date range refinement; Unicode length counts code points.
- **Done when:** unit tests green with coverage of every schema.
- **Estimate:** AI 35 min · Human 25 min.

### T-04 API platform
- **Links:** PS §1, §5.1, §6.1–6.2 (headers), §9, §10, §13.
- **Depends on:** T-02, T-03.
- **Build:** Fastify app factory (`buildApp(config)`), config from env with validation, pino logger with redaction (`password`, `cookie`, `authorization`), problem+json error handler mapping Zod errors to `422 validation` with `errors[]`, `@fastify/helmet` (CSP: `default-src 'self'`, `img-src 'self' data: <tile hosts>`), compression, `GET /api/health`, `@fastify/swagger` serving `/api/docs/openapi.json`, route registration helper that **requires** `config.role` (start-up error otherwise); modules registered explicitly from one list in `app.ts`, no auto-loading (F-4, DEC-94); graceful shutdown on `SIGTERM`/`SIGINT` (close Fastify, then the DB pool) and `unhandledRejection`/`uncaughtException` logged, then exit non-zero (F-2); static serving of `apps/web/dist` with SPA fallback (non-`/api` paths).
- **Tests first:** health returns ok with DB up and 503 with DB down; unknown route → problem+json 404; a route registered without role → `buildApp` throws; Zod failure → 422 shape; logs redact a password field.
- **Done when:** tests green; OpenAPI document served and valid (lint with `@redocly/cli` in CI).
- **Estimate:** AI 45 min · Human 30 min.

## Wave 2 — Server features

### T-05 Authentication and sessions
- **Links:** F-01; AC-01.1–01.6; BRL-01, BRL-23; ADR-008; PS §6, §10; FD F-01.
- **Depends on:** T-04.
- **Build:** `auth` module: login/logout/me; Argon2id hashing; dummy verify for unknown users; session create (32 random bytes, SHA-256 stored, cookie flags), idle and absolute expiry (`SESSION_IDLE_MIN`, `SESSION_MAX_HOURS`), `last_seen_at` update at most once a minute; `onRequest` hook loading session + user per request (inactive → delete sessions, 401); `requireRole`; `Origin` check on unsafe methods; throttling via `login_failures` (5 per username / 15 min → `429`, plus at most 100 failed sign-ins per IP / 15 min, successes not counted, DEC-78); security log events; CLI `admin:create` and `admin:create --reset-password <username>` (hidden prompt only, never an argument, variable or file; policy enforced; reset ends that user's sessions; security log event without the password — DEC-79).
- **Tests first:** AC-01.1 anonymous → 401 on a protected test route; AC-01.2 login sets cookie with HttpOnly + SameSite=Strict; AC-01.3 inactive → 403 only with the correct password; AC-01.4 wrong password → 401 + log entry; AC-01.5 logout → old cookie 401; AC-01.6 case-insensitive username, case-sensitive password; 6th failure → 429; 50 different usernames from one IP each failing once → none blocked by the IP limit (DEC-78); idle and absolute expiry (fake clock); deactivated user's open session → 401 on next request (BRL-23); foreign `Origin` on POST → 403; CLI creates an admin and refuses a weak password; a password passed as an argument is refused; reset ends the user's open sessions; the log entry has no password.
- **Done when:** tests green; log sample attached to the PR.
- **Estimate:** AI 60 min · Human 40 min.

### T-06 Authorization matrix test harness
- **Links:** BRL-01; AC-02.7, AC-03.7, AC-06.6, AC-07.4; PS §6.1.
- **Depends on:** T-05 (extended by every later API task).
- **Build:** a test that reads the registered routes (Fastify `printRoutes`/route hook list) and, for each, calls it as anonymous, viewer and admin with a minimal valid body, asserting 401 / 403 / not-401-403 by the declared role; fails if a new route has no expectation entry.
- **Tests first:** the harness itself is the test; seed one viewer and one admin.
- **Done when:** green, and CI runs it on every PR.
- **Estimate:** AI 30 min · Human 20 min.

### T-07 Users API
- **Links:** F-02; AC-02.1–02.9; BRL-02–05, BRL-23; FD F-02; PS §5.2.
- **Depends on:** T-05, T-06.
- **Build:** `users` module endpoints per PS §5.2; self and last-admin guards inside a transaction with `FOR UPDATE`; version check; reset password (not self) deletes target sessions; deactivation deletes target sessions; `user.*` log events.
- **Tests first:** every AC above; two parallel transactions demoting the last two admins → exactly one succeeds; reset → old password fails, old session 401; username duplicate by case → 409; no delete route exists (AC-02.6).
- **Done when:** tests green; matrix updated.
- **Estimate:** AI 45 min · Human 30 min.

### T-08 Categories API
- **Links:** F-03; AC-03.1–03.7; BRL-15, BRL-16; FD F-03.
- **Depends on:** T-05, T-06.
- **Build:** `categories` module per PS §5.2; trimming; per-language duplicate codes; in-use check including deleted assets; `activeAssetCount` and `inUse` in the list; version check.
- **Tests first:** AC-03.1–03.7; Arabic duplicate vs English duplicate identified separately; each name 100 characters accepted, 101 → 422 (DEC-87); "حديقة" and "حديقه" both accepted as different Arabic names (search normalization not used, DEC-81); category used only by a deleted asset → 409 `category_in_use`; rename reflected in asset details (after T-12, add then).
- **Done when:** tests green; matrix updated.
- **Estimate:** AI 30 min · Human 20 min.

### T-09 Kingdom boundary data and check
- **Links:** BRL-11; AC-04.5; ADR-006; PS §7.
- **Depends on:** T-02.
- **Build:** download geoBoundaries gbOpen SAU ADM0 and the Saudi territorial sea from Marine Regions **by the Human Owner or with their approval** (AGENTS: ask before downloading); read and record each licence, source URL, date and file hash in `data/boundary/SOURCE.md`; migration `002_boundary` loads both unchanged and stores their `ST_Union` as one `geography` row (coverage per the BO's answer to approval item 2); `geo.isInsideKingdom(lat, lon)` using `ST_Covers`.
- **Tests first:** inside: Riyadh 24.7136, 46.6753; Jeddah 21.5433, 39.1728; Farasan island 16.70, 42.12 · outside: Manama (Bahrain) 26.2285, 50.5860; Amman 31.9454, 35.9284; Red Sea mid-sea 22.0, 38.0 (beyond the territorial sea) · inside the territorial sea: a point 5 km off the Jeddah coast · near the border: one pair of points a few metres either side of a boundary vertex, computed from the loaded polygon in the test (not hard-coded); swapped lat/lon of Riyadh → outside. The listed coordinates are checked against the loaded polygon when the test is written; if one falls on the wrong side (for example a coastal point), it is replaced and the reason is written in the PR.
- **Done when:** tests green; SOURCE.md complete with the licence.
- **Estimate:** AI 30 min · Human 30 min (licence reading).

### T-10 Nearby query and GIS test oracle
- **Links:** F-05; BRL-12, BRL-13; AC-05.1–05.8; ADR-005; FD F-05.
- **Depends on:** T-09.
- **Build:** `geo.findNearby({lat, lon, categoryId, excludeId})` per FD F-05; test helper `pointAtDistance(lat, lon, bearing, metres)` using `geographiclib-geodesic` (direct problem) — used **only in tests**.
- **Tests first:** five regions × {9.99, 10.00, 10.01 m} → warn/warn/no warn; distance returned within 1 mm of GeographicLib's inverse result; same point twice; other category; deleted neighbour; `excludeId` excludes self.
- **Done when:** tests green; table of computed distances attached to the PR.
- **Estimate:** AI 35 min · Human 25 min.

### T-11 Create asset (with photo, boundary, nearby, idempotency)
- **Links:** F-04, F-05; AC-04.1–04.9, AC-05.1–05.5; BRL-06–13, BRL-20; ADR-009, ADR-011; FD F-04.
- **Depends on:** T-08, T-10.
- **Build:** `files` module (per-file limit 5,242,880 bytes, request limit 6 MB, magic-byte check, sharp re-encode stripping metadata, write-before-commit and delete-on-failure lifecycle, `reconcile()` at start-up and daily — FD F-04); `assets.create` following the FD F-04 sequence; `name_search` filled by the shared normalizer; `Idempotency-Key` required (400 if missing or not a UUID); `INSERT … ON CONFLICT DO NOTHING` + separate read; replay of a deleted asset's key → 410; responses built from the PS §5.3 objects.
- **Tests first:** all AC listed; photo 5,242,880 accepted / 5,242,881 → 413; `.jpg` containing PNG accepted, `.jpg` containing text → 415; EXIF GPS present in input and absent in stored file; a photo with EXIF orientation 6 is stored upright (width and height swapped) with no orientation tag (DEC-83); same key twice sequentially and in parallel → one asset, same number; create → delete → replay → 410 without data; insert failure deletes the new file; orphan file removed by `reconcile()`; acknowledged list covers found → 201; new neighbour not acknowledged → 409 again; client-supplied `number`/`registeredAt` → 422 (strict schema).
- **Done when:** tests green; matrix updated.
- **Estimate:** AI 60 min · Human 40 min.

### T-12 Read assets: list, search, filters, details, photo
- **Links:** F-08–F-11; AC-08.1, AC-09.1, AC-10.1–10.7, AC-11.1–11.2; BRL-14, BRL-17, BRL-24; ADR-010; FD F-08–F-11.
- **Depends on:** T-11.
- **Build:** `activeAssets()` base query used by every asset read; `GET /api/assets` with q/category/status/from/to (escaped `LIKE`, Riyadh day bounds); `GET /api/assets/{id}`; `GET /api/assets/{id}/photo` streaming with `no-store`.
- **Tests first:** AC-10.1 "105"→1050; AC-10.3 examples; `%` and `_` searched literally; end-day 23:59:59 Riyadh included, next day 00:00 excluded; from only, to only, from > to → 422; combined filters; deleted asset absent from list, details 404, photo 404; Viewer reads allowed.
- **Done when:** tests green.
- **Estimate:** AI 45 min · Human 25 min.

### T-13 Update and delete asset
- **Links:** F-06, F-07, F-05; AC-06.1–06.6, AC-07.1–07.4, AC-05.6–05.7; BRL-14, BRL-21; ADR-009; FD F-06, F-07.
- **Depends on:** T-12.
- **Build:** `PATCH` per PS §5.3 update rules (omitted/null, coordinates together, photo conflict), version check, conditional boundary and nearby, photo replace/remove (new file before commit, old file deleted after commit), `name_search` refresh; `DELETE` soft delete.
- **Tests first:** PS §5.3 rules: latitude alone → 422 `location_incomplete`, `notes: null` clears, `photo` + `removePhoto` → 422 `photo_conflict`, `name: null` → 422; two edits from version 1 → second 409 with current data; name-only edit → no nearby check even next to a same-category asset; move into 10 m → 409 nearby; category change → nearby; move outside → 422; number and date unchanged after category change; delete twice → second 404; deleted asset excluded from nearby, list, dashboard.
- **Done when:** tests green; matrix updated.
- **Estimate:** AI 50 min · Human 30 min.

### T-14 Dashboard API
- **Links:** F-12; AC-12.1–12.3; BRL-18; FD F-12.
- **Depends on:** T-05 (data from T-11 for tests).
- **Build:** `GET /api/dashboard` per PS §5.2 (zeros included).
- **Tests first:** counts after create, delete, status change, category change; zero-count category present; Viewer allowed.
- **Done when:** tests green.
- **Estimate:** AI 20 min · Human 15 min.

## Wave 3 — Web

Common to T-15–T-23: follow DS screens and the prototype's look; tokens from DS §2 as CSS variables; logical CSS properties only; every string from i18n files; every screen has loading, empty, error and permission states (DS §6); keyboard reachable; Playwright component or E2E smoke test per screen in both languages and both sizes; screenshots in the PR.

### T-15 Web foundation and F-13
- **Links:** F-13; AC-13.1–13.4; ADR-002; PS §8; DS §2–3.
- **Depends on:** T-03, T-04.
- **Build:** Vite React app; router with guarded routes; API client (fetch wrapper: credentials, problem+json → typed error, 401 → sign-in redirect); TanStack Query setup; i18n (ar default, en), `<html lang dir>` switching, `localStorage ga.lang`; `format` (dates Riyadh DD/MM/YYYY, Latin digits); tokens CSS; base components (Button, Field, Select, Dialog, Toast, Badge, StatusIcon, Skeleton, EmptyState).
- **Tests first:** unit: `formatDate('2026-12-14T22:30:00Z')` = `15/12/2026`; digits Latin in `ar`; language persists; component tests for Field error association (`aria-describedby`) and StatusIcon shapes.
- **Done when:** tests green; Storybook not required — a `/dev/components` route in dev builds only shows components in both directions (screenshots).
- **Estimate:** AI 60 min · Human 35 min.

### T-16 Sign-in and app shell (D-01, D-02)
- **Links:** F-01; AC-01.1–01.6; DS D-01, D-02.
- **Depends on:** T-05, T-15.
- **Build:** D-01 form (errors by code: invalid credentials, inactive, too many attempts); D-02 shell with role-based navigation (Assets, Dashboard; Categories and Users for admin), desktop top bar / phone bottom bar, account name and role, sign-out, language switch.
- **Tests first:** E2E: sign in as admin and viewer (nav items differ); wrong password message; sign-out returns to D-01; protected URL while signed out → D-01 → back after sign-in.
- **Done when:** E2E green; screenshots AR/EN × phone/desktop.
- **Estimate:** AI 40 min · Human 25 min.

### T-17 Map, list, search and filters (D-03, D-04)
- **Links:** F-08–F-10; AC-08.1–08.4, AC-09.1–09.2, AC-10.1–10.7; ADR-007; FD F-08–F-10; DS D-03, D-04.
- **Depends on:** T-12, T-16.
- **Build:** URL-held filter state; one query feeding map and list; Leaflet + markercluster with status `divIcon`s and legend; tile URL from config; virtualized list; search with 300 ms debounce; filter panel with chips; date range error (AC-10.7); phone Map/List toggle; empty states; selection → details panel.
- **Tests first:** E2E: an asset named `"><img src=x onerror=alert(1)>` shows as text in the list, details and marker label with no script run; list count equals rendered marker count (clusters expanded at max zoom on a small seed); search and filter cases from T-12 through the UI; invalid range message; RTL map not mirrored (attribution and zoom control positions checked).
- **Done when:** E2E green; screenshots.
- **Estimate:** AI 70 min · Human 40 min.

### T-18 Details and delete (D-05, D-08)
- **Links:** F-07, F-11; AC-07.1, AC-11.1–11.2; DS D-05, D-08.
- **Depends on:** T-17, T-13.
- **Build:** details panel (all fields, photo with alt text, coordinates LTR); admin-only Edit/Delete; confirmation dialog (native `<dialog>`, labelled); after delete: toast, list and map refresh, dashboard query invalidated.
- **Tests first:** E2E: viewer sees no actions; delete → asset gone from list and map, dashboard total −1.
- **Done when:** E2E green; screenshots.
- **Estimate:** AI 35 min · Human 20 min.

### T-19 Register and edit, nearby warning, save states (D-06, D-07, D-12)
- **Links:** F-04–F-06; AC-04.x, AC-05.x, AC-06.x; ADR-009; FD F-04–F-06; DS D-06, D-07, D-12; prototype review fixes R-02–R-08.
- **Depends on:** T-18.
- **Build:** form panel/sheet: point-first map picking (click, drag, arrow keys, Enter), fields with shared schema validation, photo upload with preview and remove, notes counter; idempotency key per opened form; save states (saving disabled, failure keeps input + retry with same key, conflict notice, nearby panel with Back / Save anyway sending acknowledged ids; changing location or category clears the warning); focus to first error.
- **Tests first:** E2E: BF-01 happy path; nearby warning then Save anyway; Back keeps input; outside-boundary error on the point; network failure (Playwright route abort) then retry → one asset; two browser contexts editing the same asset → conflict notice, the second user's input still in the form, "Show current data" then retry saves (DEC-80); keyboard-only registration.
- **Done when:** E2E green; screenshots AR/EN × phone/desktop.
- **Estimate:** AI 80 min · Human 45 min.

### T-20 Device location and camera (F-14, F-15) — Could
- **Links:** F-14, F-15; AC-14.1–14.4, AC-15.1; FD F-14, F-15.
- **Depends on:** T-19.
- **Build:** "Use my location" (Geolocation, accuracy info, denied/timeout/unavailable messages); "Take a photo" button using the capture input.
- **Tests first:** E2E with Playwright geolocation permission granted (pin set, accuracy shown, still movable) and denied (message, manual placement works).
- **Done when:** E2E green; real-phone check recorded in Phase 05 (emulation is not counted as a real device, DEC-58).
- **Estimate:** AI 25 min · Human 20 min. **May be dropped** if time runs out (Could, BA §6).

### T-21 Dashboard (D-09)
- **Links:** F-12; AC-12.1–12.3; DS D-09.
- **Depends on:** T-14, T-16.
- **Build:** total + labelled horizontal bars by category (UI language) and by status (shape + label); refetch on focus and after asset mutations.
- **Tests first:** E2E: numbers match API; change after registering an asset.
- **Done when:** E2E green; screenshots.
- **Estimate:** AI 25 min · Human 15 min.

### T-22 Categories (D-10)
- **Links:** F-03; AC-03.x; DS D-10.
- **Depends on:** T-08, T-16.
- **Build:** table + add/edit form; per-language duplicate errors; delete disabled with reason when in use; version conflict notice.
- **Tests first:** E2E: add, rename (asset shows new name), duplicate error, delete unused, in-use delete disabled.
- **Done when:** E2E green; screenshots.
- **Estimate:** AI 30 min · Human 20 min.

### T-23 Users (D-11)
- **Links:** F-02; AC-02.x; DS D-11.
- **Depends on:** T-07, T-16.
- **Build:** table + create/edit form; username rules hint; no password field on own account; reset password for others; self and last-admin controls disabled with reasons; activate/deactivate.
- **Tests first:** E2E: create viewer and sign in as them; deactivate → their open session is sent to sign-in on next action; own controls disabled; last admin protected.
- **Done when:** E2E green; screenshots.
- **Estimate:** AI 35 min · Human 20 min.

## Wave 4 — Quality and delivery

### T-24 Synthetic data generator
- **Links:** DEC-49; NFR-12; PS §11.
- **Depends on:** T-12.
- **Build:** `npm run seed:synthetic -- --assets N --seed S` (deterministic): 8 bilingual categories, 50 users (3 admins), N assets inside the Kingdom (points sampled inside the boundary polygon), all statuses, Arabic/English/mixed names with diacritics and tatweel variants, notes up to 1,000 chars, some photos, some deleted, registration dates spread over 12 months including near-midnight Riyadh times, clusters of same-category assets at 5–15 m.
- **Tests first:** generator tests: same seed → same data; all points inside the boundary; counts as requested.
- **Done when:** 10,000-asset seed loads in < 2 min; summary printed.
- **Estimate:** AI 35 min · Human 15 min.

### T-25 E2E suite and accessibility checks
- **Links:** BF-01–BF-06; NFR-03, NFR-04, NFR-06; PS §12.
- **Depends on:** T-19, T-21, T-22, T-23, T-24 (every screen the flows exercise; T-20 included if built).
- **Build:** consolidate E2E into flows BF-01–BF-06 × {ar, en} × {phone 390×844, desktop 1366×768}; local blank tile server fixture; `@axe-core/playwright` on every screen (no serious/critical); keyboard-only paths for D-01, D-03, D-06; CI job (Chromium).
- **Tests first:** the suite is the deliverable.
- **Done when:** green in CI; HTML report attached.
- **Estimate:** AI 50 min · Human 30 min.

### T-26 Performance test
- **Links:** NFR-01, NFR-02; PS §11; ADR-007.
- **Depends on:** T-17, T-21, T-24 (the measured screens and the seed).
- **Build:** `scripts/perf`: seed 10,000; Playwright timing scenarios and autocannon run per PS §11; sign-in and 5 MB photo upload timed under 5 concurrent users to check thread-pool queuing (Argon2 + sharp); `UV_THREADPOOL_SIZE` is changed only if this shows queuing (F-1, DEC-94); report `docs/05-quality/perf-<date>.md` with machine details.
- **Tests first:** the scenarios are the tests; thresholds fail the script.
- **Done when:** report with medians/worst/p95 against targets; any miss raised as a bug with options (canvas markers, index on `name_search`, payload trimming) — not silently fixed.
- **Estimate:** AI 40 min · Human 25 min.

### T-27 Delivery: image, compose, backup/restore, run instructions
- **Links:** NFR-12, NFR-13; ADR-012; PS §13, §14; DEC-60.
- **Depends on:** T-25, T-26.
- **Build:** multi-stage `Dockerfile` (build web + api, run as non-root), compose service `app` with photos volume and healthcheck; compose profile `https` with Caddy (`tls internal`, port 8443, HSTS) for phones on the local network; backup/restore scripts (bash + PowerShell) that stop `app`, dump, copy photos and write the photo manifest (PS §14); `README` run section: prerequisites, `docker compose up --build`, create admin, seed, open URL, phone run steps and certificate trust exactly as ADR-012 (DEC-88; no disabled protections); restore drill evidence; short user guide only if the BO wants it (DEC-60).
- **Tests first:** CI job builds the image and runs `/api/health`; restore drill: every restored `photo_key` resolves to a file whose SHA-256 matches the manifest, and row counts match; sign-in from a real phone over the HTTPS profile (recorded with the device and browser).
- **Done when:** a clean clone on another folder runs from the instructions alone (recorded), drill passes.
- **Estimate:** AI 45 min · Human 40 min.

---

## Totals (estimated)

| Wave | AI | Human |
|---|---|---|
| 1 Foundation | 2 h 30 min | 1 h 40 min |
| 2 Server | 6 h 45 min | 4 h 35 min |
| 3 Web | 6 h 40 min | 4 h |
| 4 Quality and delivery | 2 h 50 min | 1 h 50 min |
| **Total** | **≈ 18 h 45 min** | **≈ 12 h 05 min** |

Rework is not included above; EXECUTION_PLAN §3 adds a buffer for it.
