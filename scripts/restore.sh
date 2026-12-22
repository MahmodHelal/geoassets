#!/usr/bin/env bash
# T-27 — PS §14 / ADR-012: restore a backup into an empty system, then check it.
# Usage: scripts/restore.sh backups/<date-time> --yes
# The app database is replaced and the photo folder must be empty (e.g. after `docker compose down -v`).
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1
here="$(pwd -W 2>/dev/null || pwd)"
dir="${1:-}"
[ -n "$dir" ] && [ -f "$dir/db.dump" ] || { echo "Usage: scripts/restore.sh backups/<date-time> --yes"; exit 2; }
[ "${2:-}" = "--yes" ] || { echo "This replaces the GeoAssets database. Add --yes to go ahead."; exit 2; }
dc() { docker compose "$@"; }
psql_at() { dc exec -T db psql -U postgres -d "${2:-geoassets}" -At -c "$1"; }

dc up -d --wait db
dc stop app 2>/dev/null || true
# Checked before anything is changed: the photo folder must be empty.
dc run --rm --no-deps -T --user 0:0 --entrypoint node app /app/scripts/photos.mjs empty /data/photos \
  || { dc start app >/dev/null; echo "Nothing was changed."; exit 1; }
psql_at "DROP DATABASE IF EXISTS geoassets WITH (FORCE)" postgres
psql_at "CREATE DATABASE geoassets" postgres
dc exec -T db pg_restore -U postgres -d geoassets --no-owner < "$dir/db.dump"
# As root, to read the host folder whoever owns it; photos.mjs gives the files to the volume's owner.
dc run --rm --no-deps -T --user 0:0 -v "$here/$dir:/backup" --entrypoint node app \
  /app/scripts/photos.mjs restore /backup /data/photos

# Drill checks (PS §14): every photo_key resolves to a file with the manifest checksum; row counts match.
psql_at "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1" > "$dir/restored-keys.txt"
dc run --rm --no-deps -T -v "$here/$dir:/backup" --entrypoint node app \
  /app/scripts/photos.mjs verify /backup/restored-keys.txt /data/photos /backup/manifest.json
now="$(psql_at "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))")"
if [ "$now" != "$(cat "$dir/counts.json")" ]; then
  echo "Row counts differ: backup $(cat "$dir/counts.json"), restored $now"; exit 1
fi
echo "Row counts match: $now"
dc up -d --wait app
echo "Restore complete."
