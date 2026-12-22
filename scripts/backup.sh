#!/usr/bin/env bash
# T-27 — PS §14 / ADR-012: stop app, pg_dump -Fc, copy photos with a SHA-256 manifest, start app.
# Usage: scripts/backup.sh            → backups/<date-time>/ ; keeps the last 7 (proposed retention).
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths unchanged
here="$(pwd -W 2>/dev/null || pwd)"
stamp="$(date +%Y%m%d-%H%M%S)"
out="backups/$stamp"
mkdir -p "$out"
dc() { docker compose "$@"; }
psql_at() { dc exec -T db psql -U postgres -d geoassets -At -c "$1"; }

echo "Stopping app (no writes during the backup)…"
dc stop app
# On any failure the incomplete backup folder is removed; app is started again either way.
trap 'rc=$?; [ "$rc" -ne 0 ] && rm -rf -- "$out" && echo "Backup FAILED; nothing kept."; echo "Starting app…"; dc start app >/dev/null' EXIT

dc exec -T db pg_dump -U postgres -Fc geoassets > "$out/db.dump"
psql_at "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1" > "$out/photo-keys.txt"
psql_at "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))" > "$out/counts.json"
# As the host user, so the backup files belong to whoever ran the script (Linux bind mounts).
dc run --rm --no-deps -T --user "$(id -u):$(id -g)" -v "$here/$out:/backup" --entrypoint node app \
  /app/scripts/photos.mjs backup /backup/photo-keys.txt /data/photos /backup

echo "Backup written to $out ($(du -sh "$out" | cut -f1)); rows: $(cat "$out/counts.json")"
# Proposed retention for local use: the last 7 backups.
ls -1d backups/*/ 2>/dev/null | sort | head -n -7 | while read -r old; do
  echo "Removing old backup $old"
  rm -rf -- "$old"
done
