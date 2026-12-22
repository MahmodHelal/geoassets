# T-27 — PS §14 / ADR-012: restore a backup into an empty system, then check it.
# Usage: .\scripts\restore.ps1 -Backup backups\<date-time> -Yes
# The app database is replaced and the photo folder must be empty (e.g. after `docker compose down -v`).
param([Parameter(Mandatory = $true)][string]$Backup, [switch]$Yes)
# Docker writes progress to stderr, which Windows PowerShell 5.1 would turn into errors:
# failures are caught from exit codes instead (Invoke-Checked, Get-Sql) and stop the script with throw.
$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..")
$root = (Get-Location).Path
if (-not (Test-Path (Join-Path $Backup "db.dump"))) { throw "No db.dump in $Backup" }
if (-not $Yes) { Write-Host "This replaces the GeoAssets database. Add -Yes to go ahead."; exit 2 }
$dir = (Resolve-Path $Backup).Path
function Invoke-Checked { param([scriptblock]$Block) & $Block; if ($LASTEXITCODE -ne 0) { throw "failed: $Block" } }
function Get-Sql { param([string]$Sql, [string]$Db = "geoassets") $r = docker compose exec -T db psql -U postgres -d $Db -At -c $Sql; if ($LASTEXITCODE -ne 0) { throw "psql failed" }; $r }
function Invoke-Photos { docker compose run --rm --no-deps -T -v "${dir}:/backup" --entrypoint node app /app/scripts/photos.mjs @args; if ($LASTEXITCODE -ne 0) { throw "photos.mjs $args failed" } }

Invoke-Checked { docker compose up -d --wait db }
docker compose stop app 2>$null | Out-Null
# Checked before anything is changed: the photo folder must be empty.
try { Invoke-Photos empty /data/photos } catch { docker compose start app 2>$null | Out-Null; Write-Host "Nothing was changed."; throw }
Get-Sql "DROP DATABASE IF EXISTS geoassets WITH (FORCE)" "postgres" | Out-Null
Get-Sql "CREATE DATABASE geoassets" "postgres" | Out-Null
Invoke-Checked { cmd /c "docker compose exec -T db pg_restore -U postgres -d geoassets --no-owner < `"$dir\db.dump`"" }
Invoke-Photos restore /backup /data/photos

# Drill checks (PS §14): every photo_key resolves to a file with the manifest checksum; row counts match.
$keys = Get-Sql "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1"
[IO.File]::WriteAllLines((Join-Path $dir "restored-keys.txt"), [string[]]@($keys))
Invoke-Photos verify /backup/restored-keys.txt /data/photos /backup/manifest.json
$now = Get-Sql "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))"
$was = (Get-Content (Join-Path $dir "counts.json") -Raw).Trim()
if ("$now".Trim() -ne $was) { throw "Row counts differ: backup $was, restored $now" }
Write-Host "Row counts match: $now"
Invoke-Checked { docker compose up -d --wait app }
Write-Host "Restore complete."
