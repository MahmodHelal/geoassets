#!/usr/bin/env bash
# B-30, B-37, B-38, B-40: what backup and restore do when something is wrong.
# Usage: scripts/test/delivery-drill.sh [bash|powershell]   (build the image first: docker compose build app)
# Runs on a copy of the scripts in a temporary folder and in its own Compose project with its own
# ports and volumes, so the data and the backups of this computer are not touched.
set -euo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
kind="${1:-bash}"
export COMPOSE_PROJECT_NAME="ga_drill_$kind"
if [ "$kind" = bash ]; then export APP_PORT=18080 DB_PORT=55432; else export APP_PORT=18081 DB_PORT=55433; fi
work="$(mktemp -d)"
cp -r scripts docker docker-compose.yml "$work/"
cd "$work"
dc() { docker compose "$@"; }
grep -q "^name: $COMPOSE_PROJECT_NAME\$" <<<"$(dc config)" || { echo "not the drill project"; exit 1; }
trap 'dc down -v >/dev/null 2>&1; cd /; rm -rf -- "$work"' EXIT

q() { dc exec -T db psql -U postgres -d geoassets -At -c "$1"; }
backup() { if [ "$kind" = bash ]; then bash scripts/backup.sh; else powershell -NoProfile -ExecutionPolicy Bypass -File 'scripts\backup.ps1'; fi >out.txt 2>&1; }
restore() { if [ "$kind" = bash ]; then bash scripts/restore.sh "$1" --yes; else powershell -NoProfile -ExecutionPolicy Bypass -File 'scripts\restore.ps1' -Backup "$1" -Yes; fi >out.txt 2>&1; }
latest() { ls -1d backups/2*/ | sort | tail -n 1 | sed 's,/$,,'; }
counts() { q "SELECT (SELECT count(*) FROM categories)||'/'||(SELECT count(*) FROM assets)"; }
n=0
ok() { n=$((n + 1)); echo "ok $n - $1"; }
bad() { echo "NOT OK - $1"; cat out.txt; exit 1; }
wipe() { dc down -v >/dev/null 2>&1; }

dc up -d --no-build --wait >/dev/null 2>&1
photo=11111111-1111-4111-8111-111111111111.jpg
q "INSERT INTO categories(name_ar,name_en) VALUES ('قبل','Before')" >/dev/null
backup || bad "backup without photos"

# B-30: data but no photos. The restore must refuse and leave the data and the app as they were.
q "INSERT INTO categories(name_ar,name_en) VALUES ('بعد','After')" >/dev/null
if restore "$(latest)"; then bad "restore into a system with data was not refused"; fi
[ "$(counts)" = 2/0 ] || bad "the refused restore changed the data"
dc ps app --format '{{.State}}' | grep -q running || bad "the app was left stopped"
ok "B-30 restore refuses a system that has data but no photos"

# B-37: only complete, dated backups count and only they are removed.
mkdir -p backups/000-archive backups/zzz-notes backups/20260101-000000
echo keep >backups/000-archive/file.txt; echo keep >backups/zzz-notes/file.txt
for i in 1 2 3 4 5 6 7; do mkdir -p "backups/2026010$i-120000"; echo '{}' >"backups/2026010$i-120000/manifest.json"; done
dc exec -T app sh -c "echo photo > /data/photos/$photo"
q "INSERT INTO assets(name,name_search,category_id,status,location,photo_key,photo_type,create_request_id) SELECT 'a','a',id,'good',ST_SetSRID(ST_MakePoint(46.7,24.7),4326)::geography,'$photo','image/jpeg',gen_random_uuid() FROM categories LIMIT 1" >/dev/null
sleep 1
backup || bad "backup with a photo"
[ -f backups/000-archive/file.txt ] && [ -f backups/zzz-notes/file.txt ] && [ -d backups/20260101-000000 ] || bad "a folder that is not a backup was removed"
[ "$(ls -1d backups/2*/manifest.json | wc -l)" -eq 7 ] || bad "not exactly 7 backups kept"
ok "B-37 retention keeps 7 complete backups and touches nothing else"
good="$(latest)"

# B-40: one at a time; a failed backup leaves nothing behind and the app running.
mkdir backups/.lock
if backup; then bad "a second backup was not refused"; fi
if restore "$good"; then bad "a restore during a backup was not refused"; fi
rmdir backups/.lock
dc exec -T app sh -c "mv /data/photos/$photo /data/photos/hidden"
before="$(ls -A backups | wc -l)"
if backup; then bad "a backup with a missing photo was reported as success"; fi
[ "$(ls -A backups | wc -l)" = "$before" ] || bad "the failed backup left files"
dc ps app --format '{{.State}}' | grep -q running || bad "the app was left stopped"
ok "B-40 backups do not overlap, and a failed one leaves nothing behind"

# B-38: a damaged backup is refused before any change; a dump that fails half way leaves an empty system.
wipe
cp "$good/photos/$photo" photo.ok; echo broken >"$good/photos/$photo"
if restore "$good"; then bad "a damaged photo was not noticed"; fi
grep -q "Nothing was changed" out.txt || bad "the damaged backup was not refused first"
cp photo.ok "$good/photos/$photo"
cp "$good/db.dump" dump.ok
size="$(wc -c <dump.ok)"; head -c "$((size - 400))" dump.ok >"$good/db.dump"
if restore "$good"; then bad "a damaged database file was not noticed"; fi
grep -q "can be repeated" out.txt || bad "the failed restore did not empty the system"
cp dump.ok "$good/db.dump"
# The retry uses a full path and, on Linux, a backup folder that only its owner can read.
full="$(cd "$good" && { pwd -W 2>/dev/null || pwd; })"
chmod -R go-rwx "$good"
restore "$full" || bad "the retry with the repaired backup and a full path"
[ "$(counts)" = 2/1 ] || bad "the restored data differs"
ok "B-38 a failed restore changes nothing or leaves an empty system; the retry with a full path works"

restore "$full" && bad "a second restore over the restored data was not refused"
[ "$(counts)" = 2/1 ] || bad "the refused second restore changed the data"
[ ! -e backups/.lock ] || bad "the lock was left behind"
ok "a restored system is protected as well"
echo "drill ($kind): $n checks passed"
