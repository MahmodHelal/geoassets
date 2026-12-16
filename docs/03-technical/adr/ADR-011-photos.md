# ADR-011 — Photos: validated by content, re-encoded without metadata, stored on a local volume

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
BRL-08 / DEC-22: one optional photo, JPG or PNG, ≤ 5 MB; file upload required, camera optional. GIS reference §7: photos may carry EXIF GPS. Data must be protected (DEC-46).

## Options
| Option | For | Against |
|---|---|---|
| **A. Files on a local volume, path in the database** | Simple; backup with the volume; streams efficiently | Two things to back up (DB + folder) |
| B. `bytea` column in PostgreSQL | One backup | Bloats the database and dumps; slower list queries if misused |
| C. Object storage (S3/MinIO) | Scales | Extra service with no requirement (DEC-44) |

## Decision
**A.** Rules:
- Size limit **5 MB = 5,242,880 bytes**, checked on the raw upload (`@fastify/multipart` limit) → 5,242,880 accepted, 5,242,881 refused (BA §14).
- Type by **content** (magic bytes: `FF D8 FF` JPEG, `89 50 4E 47` PNG), not by file name or browser MIME.
- `sharp` re-encodes in the same format, first rotating the pixels to the EXIF orientation (so the photo stays upright once the tag is gone), and **removes all metadata** (including GPS); JPEG quality 85 (mozjpeg off), PNG lossless; no resizing. The result is stored as `photos/<uuid>.jpg|png`. The original is not kept (DEC-83).
- Served only through `GET /api/assets/{id}/photo` after the session check; never as a public static path. Replacing or removing a photo deletes the old file after the database commit.

## Consequences
- Stripping EXIF is an engineering protection, not a business rule: the asset location always comes from the map point (DEC-31).
