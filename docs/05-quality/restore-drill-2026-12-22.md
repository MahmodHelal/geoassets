# Restore drill — 2026-12-22

Task T-27 · NFR-13 · PS §14 · ADR-012. Run by Claude on the delivery image (`docker compose build app`). It used a separate compose project (`COMPOSE_PROJECT_NAME=geoassets-drill`, ports 8180 and 5442), so the local `geoassets` data was not touched.

**Result: pass, with both script sets** (bash and Windows PowerShell 5.1).

## Steps

1. `docker compose up -d --wait app` on empty volumes. Migrations run at start, `/api/health` returns 200, and the app runs as uid 1000 (`node`), not as root.
2. `docker compose exec app npm run seed:synthetic -- --assets 1000`, run inside the image. This gave 1,000 assets (32 deleted, 21 with a photo), 8 categories and 50 accounts.
3. Backup → `docker compose down -v` (deletes the database **and** photo volumes) → restore into the empty system.
4. The restore script checks that every restored `photo_key` resolves to a file whose SHA-256 matches the manifest, and that the asset, category and user row counts equal the backup's.

## Output: bash (`scripts/backup.sh`, `scripts/restore.sh`)

```
== backup
Stopping app (no writes during the backup)…
photos: 21 copied, manifest written
Backup written to backups/20261222-020316 (1.4M); rows: {"assets" : 1000, "categories" : 8, "users" : 50}
Starting app…
== wipe: docker compose down -v (drill project)
== restore
DROP DATABASE
CREATE DATABASE
photos: 21 restored
photo check OK: 21 photo_key(s), every file present with the manifest SHA-256
Row counts match: {"assets" : 1000, "categories" : 8, "users" : 50}
Restore complete.
== health
{"status":"ok"}
```

## Output: PowerShell (`scripts/backup.ps1`, `scripts/restore.ps1`)

```
﻿  assets: 1000 (active 968, deleted 32, with photo 21, 5–15 m neighbours 130)
== backup (PowerShell)
Stopping app (no writes during the backup)...
photos: 21 copied, manifest written
Starting app...
Backup written to backups\20261222-020502; rows: {"assets" : 1000, "categories" : 8, "users" : 50}
  photos 1
  counts.json 50
  db.dump 1376626
  manifest.json 2470
  photo-keys.txt 882
== wipe: docker compose down -v (drill project)
== restore (PowerShell)
photos: 21 restored
photo check OK: 21 photo_key(s), every file present with the manifest SHA-256
Row counts match: {"assets" : 1000, "categories" : 8, "users" : 50}
Restore complete.
== health
{"status":"ok"}
```

## Restore into a system that is not empty

Run before `down -v`, both scripts refuse with "the photo folder is not empty (21 photos)" and "Nothing was changed.". The 1,000 assets are still there and `app` is running again. The photo check now runs before the database is dropped; CI found this order problem (PR #28), and the CI job checks it on every run.

## Linux

The CI job `image` (ubuntu) runs the same drill. On Linux, the photo step of the backup runs as the host user and the restore runs as root, then gives the files to the app user (uid 1000). Docker Desktop on Windows had hidden this ownership issue.

## Retention

With 7 older backup folders present, a new backup kept the newest 7 and removed the 4 oldest ("Removing old backup …" lines). This proposed retention is for local use only.

## HTTPS profile (`docker compose --profile https up -d`)

Checked from this computer with Node.js `fetch`, trusting only Caddy's local root certificate (`NODE_EXTRA_CA_CERTS`). No certificate check was turned off.

- `https://localhost:8443/signin` returned 200 with `Strict-Transport-Security: max-age=31536000`.
- Without the root certificate, the connection is refused (`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`).
- Using the computer's **LAN IP** (`LAN_HOST`, `APP_ORIGIN=https://<IP>:8443`), the page returned 200 and a wrong-password sign-in through Caddy returned 401 `invalid_credentials`, which shows the Origin check passes behind the proxy.
- Fixed during the drill: browsers send no SNI for an IP address, so Caddy now sets `default_sni` to `LAN_HOST`.

## Not done here (Human Owner)

- **Sign-in from a real phone** over the HTTPS profile, recorded with the device and browser (T-27 test).
- **Clean clone in another folder**, run from the README alone (T-27 "done when").
