# T-27 — PS §14 / ADR-012: stop app, pg_dump -Fc, copy photos with a SHA-256 manifest, start app.
# Usage: .\scripts\backup.ps1        → backups\<date-time>\ ; keeps the last 7 (proposed retention).
# Docker writes progress to stderr, which Windows PowerShell 5.1 would turn into errors:
# failures are caught from exit codes instead (Invoke-Checked, Get-Sql) and stop the script with throw.
$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..")
$root = (Get-Location).Path
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$out = Join-Path "backups" $stamp
New-Item -ItemType Directory -Force $out | Out-Null
function Invoke-Checked { param([scriptblock]$Block) & $Block; if ($LASTEXITCODE -ne 0) { throw "failed: $Block" } }
function Get-Sql { param([string]$Sql) $r = docker compose exec -T db psql -U postgres -d geoassets -At -c $Sql; if ($LASTEXITCODE -ne 0) { throw "psql failed" }; $r }

Write-Host "Stopping app (no writes during the backup)..."
Invoke-Checked { docker compose stop app }
try {
  # cmd keeps the dump bytes unchanged (PowerShell 5.1 pipes re-encode binary output).
  Invoke-Checked { cmd /c "docker compose exec -T db pg_dump -U postgres -Fc geoassets > `"$out\db.dump`"" }
  $keys = Get-Sql "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1"
  [IO.File]::WriteAllLines((Join-Path $root "$out\photo-keys.txt"), [string[]]@($keys))
  $counts = Get-Sql "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))"
  [IO.File]::WriteAllText((Join-Path $root "$out\counts.json"), "$counts`n")
  Invoke-Checked { docker compose run --rm --no-deps -T -v "${root}\${out}:/backup" --entrypoint node app /app/scripts/photos.mjs backup /backup/photo-keys.txt /data/photos /backup }
} catch {
  Remove-Item -Recurse -Force -Confirm:$false $out
  Write-Host "Backup FAILED; nothing kept."
  throw
} finally {
  Write-Host "Starting app..."
  docker compose start app | Out-Null
}
Write-Host "Backup written to $out; rows: $counts"
# Proposed retention for local use: the last 7 backups.
Get-ChildItem backups -Directory | Sort-Object Name | Select-Object -SkipLast 7 | ForEach-Object {
  Write-Host "Removing old backup $($_.Name)"
  Remove-Item -Recurse -Force -Confirm:$false $_.FullName
}
