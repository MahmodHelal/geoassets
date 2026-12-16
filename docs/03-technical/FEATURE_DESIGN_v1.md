# GeoAssets — Feature-Level Solution Design v1

> **Status:** v1, **approved by the BO on 2026-12-16 (DEC-90)**, with the item answers DEC-75–DEC-88 applied. Implementation starts only after the peer review and the BO's go (DEC-93).
> **How to read:** one section per feature `F-xx`. Shared decisions are only linked: project spec = [TECH_SPEC_PROJECT_v1.md](TECH_SPEC_PROJECT_v1.md) (§ numbers below refer to it), screens = [DESIGN_SPEC_v1.md](../02-design/DESIGN_SPEC_v1.md), rules and acceptance criteria = [BUSINESS_ANALYSIS_v1.md](../01-business/BUSINESS_ANALYSIS_v1.md). Tasks that build each feature: [TASKS_v1.md](TASKS_v1.md).

## Summary

| F | Feature | Screens | Endpoints (§5.2) | Modules | Tasks |
|---|---|---|---|---|---|
| F-01 | Sign in / out | D-01, D-02 | `auth/*` | auth | T-05, T-15, T-16 |
| F-02 | Accounts | D-11 | `users*` | users, auth | T-07, T-23 |
| F-03 | Categories | D-10 | `categories*` | categories | T-08, T-22 |
| F-04 | Register asset | D-06, D-12 | `POST assets` | assets, geo, files | T-09, T-10, T-11, T-19 |
| F-05 | Nearby warning | D-07 | inside `POST/PATCH assets` | geo | T-10, T-11, T-13, T-19 |
| F-06 | Edit asset | D-06, D-07, D-12 | `PATCH assets/{id}` | assets, geo, files | T-13, T-19 |
| F-07 | Delete asset | D-08 | `DELETE assets/{id}` | assets | T-13, T-18 |
| F-08 | Map | D-03 | `GET assets` | assets | T-12, T-17 |
| F-09 | List | D-03 | `GET assets` | assets | T-12, T-17 |
| F-10 | Search and filters | D-04 | `GET assets` | assets | T-03, T-12, T-17 |
| F-11 | Details | D-05 | `GET assets/{id}`, `/photo` | assets, files | T-12, T-18 |
| F-12 | Dashboard | D-09 | `GET dashboard` | dashboard | T-14, T-21 |
| F-13 | Language and direction | all | — | web i18n | T-15 |
| F-14 | Device location (Could) | D-06 | — (browser only) | web | T-20 |
| F-15 | Camera photo (Could) | D-06 | `POST/PATCH assets` | web | T-20 |

---

## F-01 Sign in and sign out
- **Flow:** D-01 form → `POST /api/auth/login`. Server: throttle check (§6, ADR-008) → find user by `lower(username)` → verify Argon2id hash (also run a dummy verify when the user is unknown, so timing does not reveal usernames) → if the password is wrong: log `auth.login_failed`, record a failure, `401 invalid_credentials` → if correct but `is_active = false`: `403 account_inactive` → else create session, set cookie, log `auth.login_succeeded`, return the user.
- **Web:** on `401` from any call, the API client clears cached data and routes to D-01 with `returnTo`. On start, `GET /api/auth/me` decides between D-01 and D-02.
- **Edge cases:** username with other letter case (AC-01.6), password differing only in case refused, blocked user gets `429` even with the correct password until the block ends, sign-out deletes the session row (AC-01.5).
- **Tests first:** AC-01.1–01.6 as API tests; matrix test covers AC-01.1 for every route; E2E sign-in/out in both languages.

## F-02 Manage user accounts
- **Rules in `users.service`:** create (username regex, unique ignoring case, full name 1–100, password policy §16) → `409 username_taken` / `422`. Update: `self_change_forbidden` when the actor edits their own `role` or `isActive`; `last_admin` when the change would leave zero active admins — checked **inside the transaction** with `SELECT ... FOR UPDATE` on active admins so two Administrators cannot demote each other at the same moment. Version check (ADR-009). Password reset: not for self (AC-02.3 says "another user"; D-11 shows no password field for the own account), hashes the new password, deletes that user's sessions.
- **Effect at next request (BRL-23):** the auth hook re-reads `is_active` and `role` on every request; deactivation also deletes the user's sessions.
- **Logs:** every change → `user.*` event (AC-02.8).
- **Web D-11:** table + form as in the prototype; the role and deactivate controls are disabled with the reason for self and for the last active admin (the server still enforces).
- **Tests first:** AC-02.1–02.9 including the two-admins race (two transactions in parallel), username boundaries (2/3/30/31 chars, space, Arabic letter, case duplicate).

## F-03 Manage categories
- **Rules:** names trimmed, required, unique per language as typed (ADR-010) → `409 name_ar_taken` / `name_en_taken`, the error names the field (AC-03.3). Delete: `SELECT 1 FROM assets WHERE category_id = $id LIMIT 1` (deleted assets included, BRL-16) → `409 category_in_use`; the foreign key is the backstop.
- **List:** `GET /api/categories` returns `activeAssetCount` and `inUse` (any asset, including deleted) so D-10 can disable Delete with the reason.
- **Rename:** names are read through the join, so every asset shows the new name immediately (AC-03.6).
- **Tests first:** AC-03.1–03.7; category used only by a deleted asset → delete refused.

## F-04 Register an asset
- **Sequence:**
```mermaid
sequenceDiagram
  participant W as Web D-06
  participant A as API assets
  participant G as geo
  participant F as files
  participant D as DB
  W->>W: idempotency key = UUID when the form opens
  W->>A: POST /api/assets (data, photo?, Idempotency-Key)
  A->>D: key already used? → active: 200 with it · deleted: 410 asset_deleted
  A->>A: schema validation (shared Zod)
  A->>G: inside boundary? (ST_Covers)
  G-->>A: no → 422 outside_boundary
  A->>G: nearby (same category, active, ≤10 m)
  G-->>A: list not covered by acknowledgedNearbyIds → 409 nearby_assets
  A->>F: validate + re-encode photo → write final file photos/<new uuid>
  A->>D: INSERT … ON CONFLICT (create_request_id) DO NOTHING RETURNING * (one statement, autocommit)
  alt row returned
    A-->>W: 201 asset
  else key taken meanwhile
    A->>F: delete the file just written
    A->>D: read asset by key (separate query)
    A-->>W: 200 asset (or 410 if deleted)
  end
```
- **Photo file lifecycle (create and update):** the processed file is written under a new random name **before** the database change; the database change is one statement or one transaction; if it fails or does not commit, the new file is deleted in a `finally` block. On update with a replaced or removed photo, the **old** file is deleted only **after** the commit. If the process stops between the file write and the commit (crash), the file is an orphan: at start-up and once a day, `files.reconcile()` deletes files in `PHOTO_DIR` that no asset row references (active or deleted) and that are older than one hour. A row never points to a missing file, because the file always exists before the row that references it.
- **Key race:** handled without catching an exception inside a transaction: `ON CONFLICT DO NOTHING` returns no row, then a separate read returns the winner (PostgreSQL would reject further statements in a failed transaction).
- **Web:** D-06 per the prototype. On failure the form keeps its input and the same key (BRL-20). Save is disabled while saving.
- **Tests first:** file write fails → no row; insert fails → new file deleted; simulated crash after the write → `reconcile()` removes the orphan; create → delete → replay key → 410; AC-04.1–04.9: required fields, 100/101 and 1,000/1,001 characters, photo 5,242,880 / 5,242,881 bytes, PNG renamed `.jpg` accepted by content, text file renamed `.jpg` refused, outside boundary, same key twice → one asset, number and date not settable (extra fields ignored or refused by the strict schema).

## F-05 Nearby-asset warning
- **Query** (geo module, ADR-005): `SELECT id, number, name, status, ST_Distance(location, $p) AS distance_m FROM assets WHERE deleted_at IS NULL AND category_id = $c AND ($self IS NULL OR id <> $self) AND ST_DWithin(location, $p, 10) ORDER BY distance_m`.
- **Decision:** let `found` = query result. If `found` is empty → continue. If every id in `found` is in `acknowledgedNearbyIds` → continue. Else → `409 nearby_assets` with `found` (ADR-009). No reason is stored (BRL-12).
- **Web D-07:** inline panel listing number, name, status and distance (rounded to 0.1 m for display only); "Back to edit" keeps input; "Save anyway" resends with the listed ids. Changing location or category after the warning clears it and requires a new check (prototype fix R-03).
- **Tests first (GIS):** GeographicLib-generated points at 9.99 / 10.00 / 10.01 m in several regions (Riyadh, Jeddah coast, Tabuk north, Jazan south, Eastern Province), different category, deleted neighbour, two assets at the identical point, edit without moving → no self warning, edit moving next to another → warning, edit of name/status only → no check (AC-05.1–05.8).

## F-06 Edit an asset
- **Rules:** same validation as create for changed fields; boundary only when the location changes; nearby only when location or category changes (AC-05.6/05.7); `number` and `registered_at` are never in the update schema (AC-06.3); field rules for omitted/null values, coordinates sent together and photo conflicts per PS §5.3; optimistic version (ADR-009); photo replace or remove (`removePhoto: true`) — old file deleted after commit.
- **Conflict:** `409 version_conflict` includes the current asset; D-12 shows the notice and "Show current data" (the user's input stays visible until they choose).
- **Tests first:** AC-06.1–06.6; two edits from version 1; photo replace and remove; category change triggers nearby; Viewer refused.

## F-07 Delete an asset
- **Rule:** `UPDATE assets SET deleted_at = now() WHERE id = $id AND deleted_at IS NULL` → 0 rows → 404. Photo file kept (soft delete; restore is future work, DEC-65) and included in backups. Replaying the creation key of a deleted asset returns `410 asset_deleted` (ADR-009).
- **Effects:** every read query has `deleted_at IS NULL` (list, details, photo, nearby, dashboard) — enforced by using one repo function `activeAssets()` as the base of all asset reads (BRL-14).
- **Web D-08:** confirmation dialog, then toast and the asset leaves the map and list.
- **Tests first:** AC-07.1–07.4; deleted asset → 404 on details and photo; category still in use.

## F-08 Map · F-09 List · F-10 Search and filters
- **One request, two views (BRL-17):** the web app holds the filter state in the URL (`?q=&category=&status=&from=&to=`), calls `GET /api/assets` once per change (debounced 300 ms for typing), and feeds the **same array** to the map and the list. They cannot disagree because they share one result.
- **API:** builds the query from `activeAssets()` + `name_search LIKE` / `number::text LIKE` (ADR-010) + category, status, Riyadh-day bounds; `from > to` → `422 invalid_date_range` (AC-10.7); one bound alone allowed.
- **Map (ADR-007):** markercluster with `chunkedLoading`; status shape `divIcon` whose `html` is a DOM element (constant SVG; `aria-label` = `<number> <name> — <status>` set with `setAttribute`, never an HTML string with data, ADR-007); legend; select → D-05. Fit bounds to results on filter change.
- **List:** TanStack Virtual rows (number, name, category in UI language, status badge, date); keyboard navigation; empty states for "no assets" vs "no match".
- **Payload:** ~10,000 compact items ≈ 1 MB JSON, ≈ 150 KB gzipped (compression on); measured in T-26.
- **Tests first:** AC-08.1–08.4, AC-09.1–09.2, AC-10.1–10.7: Arabic normalization examples, "105" → 1050, wildcard characters literal, date on the end day at 23:59 Riyadh included and at 00:00 next day excluded, combined filters, list count = map marker count (E2E).

## F-11 Asset details
- `GET /api/assets/{id}` + photo via `/photo` (session-checked, `no-store`). Category name from the cached categories list in the UI language. Coordinates shown with 6 decimals, left-to-right. Viewer sees no Edit/Delete (AC-11.2), and the API refuses them anyway.

## F-12 Dashboard
- `SELECT count(*)` total, `GROUP BY category_id`, `GROUP BY status` on `activeAssets()`; categories with zero assets included (left join). The web app refetches when it gains focus and after any asset save or delete (AC-12.2).
- **Tests first:** numbers change after create, delete, status change and category change; deleted assets not counted.

## F-13 Language and direction
- §8 of the project spec. Every screen is tested in both languages; strings never concatenated with data in a way that breaks RTL (use ICU placeholders in i18next).
- **Tests first:** AC-13.1–13.4: default Arabic RTL, switch persists after reload, dates DD/MM/YYYY with Latin digits in both languages.

## F-14 Use the device location (Could)
- Browser Geolocation only (no server change): sets the pin and shows accuracy as information (DEC-32); the pin stays movable; denied, timeout or unavailable → message + manual placement (AC-14.3). Boundary and nearby run as usual on save (AC-14.4).
- Requires a secure context: works on `localhost` and on HTTPS; on a phone over plain LAN HTTP the browser blocks it — documented in the run instructions.

## F-15 Take the photo with the camera (Could)
- A second file input with `accept="image/jpeg,image/png" capture="environment"` behind a "Take a photo" button; the normal upload stays (AC-15.1). Same server validation (BRL-08). iPhone HEIC photos: the browser converts to JPEG for `accept="image/jpeg"` in most cases; if a HEIC reaches the server it is refused with `photo_type` — listed as a known limit.
