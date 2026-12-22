#!/usr/bin/env bash
# T-27 — PS §14 / ADR-012: stop app, pg_dump -Fc, copy photos with a SHA-256 manifest, start app.
# Usage: scripts/backup.sh            → backups/<date-time>/ ; keeps the last 7 (proposed retention).
# The backup is written to backups/.partial-<date-time> and gets its final name only when complete.
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths unchanged
here="$(pwd -W 2>/dev/null || pwd)"
dc() { docker compose "$@"; }
psql_at() { dc exec -T db psql -U postgres -d geoassets -At -c "$1"; }

mkdir -p backups
# One backup or restore at a time (B-40).
if ! mkdir backups/.lock 2>/dev/null; then
  echo "Another backup or restore is running. If none is, delete the folder backups/.lock and try again."
  exit 1
fi
stamp="$(date +%Y%m%d-%H%M%S)"
out="backups/$stamp"
part="backups/.partial-$stamp"
stopped=0
was_running=""
start_app() { stopped=0; echo "Starting app…"; dc start app >/dev/null; }
finish() {
  rc=$?
  trap - EXIT
  if [ -d "$part" ]; then
    # The app must start again and the lock must go, whatever happens to the unfinished files (B-66).
    if rm -rf -- "$part"; then echo "Backup FAILED; nothing kept."
    else echo "Backup FAILED. Delete the unfinished folder $part by hand."; fi
  fi
  if [ "$stopped" = 1 ] && ! start_app; then echo "The app could not be started."; [ "$rc" -ne 0 ] || rc=1; fi
  rmdir backups/.lock 2>/dev/null || true
  exit "$rc"
}
trap finish EXIT
trap 'exit 130' INT TERM

# The clock can go back: never write into, or report, a backup that is already there (B-67).
if [ -e "$out" ]; then echo "$out already exists. Wait a second and try again."; exit 1; fi
was_running="$(dc ps -q app)" # an app that was stopped on purpose stays stopped (B-68)
mkdir "$part"
echo "Stopping app (no writes during the backup)…"
[ -z "$was_running" ] || stopped=1
dc stop app
dc exec -T db pg_dump -U postgres -Fc geoassets > "$part/db.dump"
psql_at "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1" > "$part/photo-keys.txt"
psql_at "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))" > "$part/counts.json"
# As the host user, so the backup files belong to whoever ran the script (Linux bind mounts).
dc run --rm --no-deps -T --user "$(id -u):$(id -g)" -v "$here/$part:/backup" --entrypoint node app \
  /app/scripts/photos.mjs backup /backup/photo-keys.txt /data/photos /backup
if [ -e "$out" ]; then echo "$out appeared during the backup."; exit 1; fi
mv "$part" "$out"
echo "Backup written to $out ($(du -sh "$out" | cut -f1)); rows: $(cat "$out/counts.json")"

# The backup is safe from here on: a later error is reported but never deletes it.
rc=0
[ -z "$was_running" ] || start_app || { echo "The backup is complete, but the app could not be started."; rc=1; }
# Proposed retention for local use: the last 7 complete backups. Other folders are never touched.
old=()
for d in backups/*/; do
  d="${d%/}"
  if [[ "${d##*/}" =~ ^[0-9]{8}-[0-9]{6}$ ]] && [ ! -L "$d" ] && [ -f "$d/manifest.json" ]; then old+=("$d"); fi
done
for ((i = 0; i < ${#old[@]} - 7; i++)); do
  [ "${old[$i]}" != "$out" ] || continue # never the new one, if the clock went back (B-67)
  echo "Removing old backup ${old[$i]}"
  rm -rf -- "${old[$i]}" || { echo "Could not remove ${old[$i]}"; rc=1; }
done
exit "$rc"
