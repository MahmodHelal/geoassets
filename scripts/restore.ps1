# T-27 — PS §14 / ADR-012: restore a backup into an empty system, then check it.
# Usage: .\scripts\restore.ps1 -Backup backups\<date-time> -Yes
# The system must be empty: no users, categories, assets or photos (e.g. after `docker compose down -v`).
# The backup is checked first; if a later step fails, the system is emptied again so it can be retried.
param([Parameter(Mandatory = $true)][string]$Backup, [switch]$Yes)
# Docker writes progress to stderr, which Windows PowerShell 5.1 would turn into errors:
# failures are caught from exit codes instead (Invoke-Checked, Get-Sql) and stop the script with throw.
$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..")
$root = (Get-Location).Path
if (-not (Test-Path (Join-Path $Backup "db.dump"))) { Write-Host "No db.dump in $Backup"; exit 2 }
if (-not $Yes) { Write-Host "This restores into an empty GeoAssets system. Add -Yes to go ahead."; exit 2 }
$dir = (Resolve-Path $Backup).Path
function Invoke-Checked { param([scriptblock]$Block) & $Block; if ($LASTEXITCODE -ne 0) { throw "failed: $Block" } }
function Get-Sql { param([string]$Sql, [string]$Db = "geoassets") $r = docker compose exec -T db psql -U postgres -d $Db -v ON_ERROR_STOP=1 -At -c $Sql; if ($LASTEXITCODE -ne 0) { throw "psql failed" }; $r }
function Invoke-Photos { docker compose run --rm --no-deps -T --user 0:0 -v "${dir}:/backup" --entrypoint node app /app/scripts/photos.mjs @args; if ($LASTEXITCODE -ne 0) { throw "photos.mjs $args failed" } }
function Clear-Database {
  Get-Sql "DROP DATABASE IF EXISTS geoassets WITH (FORCE)" "postgres" | Out-Null
  Get-Sql "CREATE DATABASE geoassets" "postgres" | Out-Null
}

New-Item -ItemType Directory -Force backups | Out-Null
$lock = Join-Path $root "backups\.lock"
try { New-Item -ItemType Directory $lock -ErrorAction Stop | Out-Null }
catch { Write-Host "Another backup or restore is running. If none is, delete the folder backups\.lock and try again."; exit 1 }
$changed = $false
$hadApp = $false # true when this script stops a running app; an app that was stopped stays stopped (B-68)
$code = 0
try {
  # Everything that can be refused is checked before anything is changed.
  Invoke-Photos check /backup
  Invoke-Checked { docker compose up -d --wait db }
  if (Invoke-Checked { docker compose ps -q app }) { $hadApp = $true; Invoke-Checked { docker compose stop app } }
  Invoke-Photos empty /data/photos
  # Every table that exists is counted, also in a half-built database (B-62).
  if ((Get-Sql "SELECT count(*) FROM pg_database WHERE datname='geoassets'" "postgres") -ne "0") {
    $rows = Get-Sql "SELECT coalesce(sum((xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM public.%I', tablename), false, true, '')))[1]::text::bigint), 0) FROM pg_tables WHERE schemaname='public' AND tablename IN ('users','categories','assets')"
    if ($rows -ne "0") { throw "The system is not empty ($rows users, categories and assets). To replace it: docker compose down -v, which deletes its data, then restore." }
  }

  $changed = $true
  Clear-Database
  Invoke-Checked { cmd /c "docker compose exec -T db pg_restore -U postgres -d geoassets --no-owner --single-transaction --exit-on-error < `"$dir\db.dump`"" }
  Invoke-Photos restore /backup /data/photos

  # Drill checks (PS §14): every photo_key resolves to a file with the manifest checksum; row counts match.
  $keys = Get-Sql "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1"
  [IO.File]::WriteAllLines((Join-Path $dir "restored-keys.txt"), [string[]]@($keys))
  Invoke-Photos verify /backup/restored-keys.txt /data/photos /backup/manifest.json
  $now = Get-Sql "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))"
  $was = (Get-Content -LiteralPath (Join-Path $dir "counts.json") -Raw).Trim()
  if ("$now".Trim() -ne $was) { throw "Row counts differ: backup $was, restored $now" }
  Write-Host "Row counts match: $now"
  $changed = $false # complete and checked: a start-up error must not remove it
  docker compose up -d --wait app
  if ($LASTEXITCODE -ne 0) { Write-Host "The data is restored, but the app did not start."; $code = 1 }
  else { Write-Host "Restore complete." }
} catch {
  $code = 1
  Write-Host "$_"
  if (-not $changed) { Write-Host "Nothing was changed." }
  else {
    try { Clear-Database; Invoke-Photos clear /data/photos; Write-Host "Restore FAILED; the system is empty again and the restore can be repeated." }
    catch { Write-Host "Restore FAILED and the system could not be emptied: run docker compose down -v before the next try." }
  }
  if ($hadApp) { docker compose start app | Out-Null; if ($LASTEXITCODE -ne 0) { Write-Host "The app could not be started." } }
} finally {
  Remove-Item -LiteralPath $lock -Force -Confirm:$false
}
exit $code
