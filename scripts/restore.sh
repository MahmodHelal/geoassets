#!/usr/bin/env bash
# T-27 — PS §14 / ADR-012: restore a backup into an empty system, then check it.
# Usage: scripts/restore.sh backups/<date-time> --yes
# The system must be empty: no users, categories, assets or photos (e.g. after `docker compose down -v`).
# The backup is checked first; if a later step fails, the system is emptied again so it can be retried.
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1
[ -n "${1:-}" ] && [ -f "$1/db.dump" ] || { echo "Usage: scripts/restore.sh backups/<date-time> --yes"; exit 2; }
[ "${2:-}" = "--yes" ] || { echo "This restores into an empty GeoAssets system. Add --yes to go ahead."; exit 2; }
dir="$(cd "$1" && { pwd -W 2>/dev/null || pwd; })" # one full path for every step (B-38)
dc() { docker compose "$@"; }
psql_at() { dc exec -T db psql -U postgres -d "${2:-geoassets}" -v ON_ERROR_STOP=1 -At -c "$1"; }
# As root, to read the host folder whoever owns it; photos.mjs gives the files to the volume's owner.
photos() { dc run --rm --no-deps -T --user 0:0 -v "$dir:/backup" --entrypoint node app /app/scripts/photos.mjs "$@"; }
empty_database() {
  psql_at "DROP DATABASE IF EXISTS geoassets WITH (FORCE)" postgres
  psql_at "CREATE DATABASE geoassets" postgres
}

mkdir -p backups
if ! mkdir backups/.lock 2>/dev/null; then
  echo "Another backup or restore is running. If none is, delete the folder backups/.lock and try again."
  exit 1
fi
changed=0
had_app="" # set when this script stops a running app; an app that was stopped stays stopped (B-68)
finish() {
  rc=$?
  trap - EXIT
  if [ "$rc" -ne 0 ]; then
    if [ "$changed" = 0 ]; then echo "Nothing was changed."
    elif empty_database >/dev/null && photos clear /data/photos; then
      echo "Restore FAILED; the system is empty again and the restore can be repeated."
    else echo "Restore FAILED and the system could not be emptied: run docker compose down -v before the next try."; fi
    [ -z "$had_app" ] || dc start app >/dev/null || echo "The app could not be started."
  fi
  rmdir backups/.lock 2>/dev/null || true
  exit "$rc"
}
trap finish EXIT
trap 'exit 130' INT TERM

# Everything that can be refused is checked before anything is changed.
photos check /backup
running="$(dc ps -q app)"
dc up -d --wait db
if [ -n "$running" ]; then had_app=1; dc stop app; fi
photos empty /data/photos
# Each answer is kept first: a question that fails inside `if [ … ]` would count as "no" and let the
# restore go on to delete the data. Every table that exists is counted, also in a half-built database
# (B-62).
exists="$(psql_at "SELECT count(*) FROM pg_database WHERE datname='geoassets'" postgres)"
rows=0
if [ "$exists" != 0 ]; then rows="$(psql_at "SELECT coalesce(sum((xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM public.%I', tablename), false, true, '')))[1]::text::bigint), 0) FROM pg_tables WHERE schemaname='public' AND tablename IN ('users','categories','assets')")"; fi
if [ "$rows" != 0 ]; then
  echo "The system is not empty ($rows users, categories and assets). To replace it: docker compose down -v, which deletes its data, then restore."
  exit 1
fi

changed=1
empty_database
dc exec -T db pg_restore -U postgres -d geoassets --no-owner --single-transaction --exit-on-error < "$dir/db.dump"
photos restore /backup /data/photos

# Drill checks (PS §14): every photo_key resolves to a file with the manifest checksum; row counts match.
psql_at "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1" > "$dir/restored-keys.txt"
photos verify /backup/restored-keys.txt /data/photos /backup/manifest.json
now="$(psql_at "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))")"
if [ "$now" != "$(cat "$dir/counts.json")" ]; then
  echo "Row counts differ: backup $(cat "$dir/counts.json"), restored $now"; exit 1
fi
echo "Row counts match: $now"
changed=0 # the restored data is complete and checked: a start-up error must not remove it
had_app=""
dc up -d --wait app || { trap - EXIT; rmdir backups/.lock; echo "The data is restored, but the app did not start."; exit 1; }
echo "Restore complete."
