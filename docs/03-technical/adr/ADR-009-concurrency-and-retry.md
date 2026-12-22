# ADR-009 — Saving safely: version numbers for edits, idempotency keys for creation, acknowledged nearby lists

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
BRL-20 (retry never duplicates, input kept), BRL-21 / DEC-18 (concurrent edits never overwrite silently; method recommended in Engineering Planning), BRL-12 (warning, then continue or go back).

## Options — concurrent edits
| Option | For | Against |
|---|---|---|
| **A. Optimistic version number** | No locks; the second save is refused with the current data so the user decides | The second user retypes their change |
| B. Pessimistic lock when the edit form opens | No conflict at save | Abandoned forms keep locks; needs expiry and unlock screens |
| C. Last write wins | Simple | Violates BRL-21 |

## Decision
1. **Edits:** each asset has `version` (starts at 1). The client sends the version it loaded; the update runs `... WHERE id = $id AND version = $v AND deleted_at IS NULL` and increments `version`. No row updated → `409 version_conflict` with the current asset; the form keeps the user's input and shows "Another user changed this asset" (D-12). Same for categories and users.
2. **Creation:** the form generates a UUID `Idempotency-Key` when it opens and sends it with every attempt. `assets.create_request_id` is unique and stays reserved after deletion. The insert is `INSERT … ON CONFLICT (create_request_id) DO NOTHING RETURNING *`; when no row comes back, a separate query reads the asset with that key: active → `200` with it; deleted → `410 asset_deleted` with no asset data (AC-07.2). A key is never reused to create a new asset. The replay returns the stored asset even if the repeated request's body differs (the key identifies the user's one attempt). If the user changed the form after a lost answer, the web form then saves the difference as an edit of that asset (B-33, 2026-12-22). Only fields this user changed are sent, and if the asset has been edited meanwhile the form shows that first (B-44, 2026-12-23). The form keeps its input after a failure (TanStack Query does not clear it).
3. **Nearby warning:** the save returns `409 nearby_assets` with the list. "Save anyway" resends with `acknowledgedNearbyIds`. The server checks again and saves only if every nearby asset now found is in that list; otherwise it returns the new list. This closes the gap where another asset appeared in between. The last check and the write run in one transaction under a lock per category (`pg_advisory_xact_lock`), so two saves at the same moment cannot miss each other (B-34, 2026-12-22).
4. **Delete:** a delete of an already deleted asset returns `404`; no version check (deleting is the user's explicit, final intent).

## Consequences
- Tests: two edits from version 1 → second gets 409 and no data lost; the same create sent twice (same key) → one asset; nearby list changed between warning and confirm → second warning.
