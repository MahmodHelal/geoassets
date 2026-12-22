# T-27 — PS §14 / ADR-012: stop app, pg_dump -Fc, copy photos with a SHA-256 manifest, start app.
# Usage: .\scripts\backup.ps1        → backups\<date-time>\ ; keeps the last 7 (proposed retention).
# The backup is written to backups\.partial-<date-time> and gets its final name only when complete.
# Docker writes progress to stderr, which Windows PowerShell 5.1 would turn into errors:
# failures are caught from exit codes instead (Invoke-Checked, Get-Sql) and stop the script with throw.
$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..")
$root = (Get-Location).Path
function Invoke-Checked { param([scriptblock]$Block) & $Block; if ($LASTEXITCODE -ne 0) { throw "failed: $Block" } }
function Get-Sql { param([string]$Sql) $r = docker compose exec -T db psql -U postgres -d geoassets -At -c $Sql; if ($LASTEXITCODE -ne 0) { throw "psql failed" }; $r }

New-Item -ItemType Directory -Force backups | Out-Null
# One backup or restore at a time (B-40).
$lock = Join-Path $root "backups\.lock"
try { New-Item -ItemType Directory $lock -ErrorAction Stop | Out-Null }
catch { Write-Host "Another backup or restore is running. If none is, delete the folder backups\.lock and try again."; exit 1 }
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$out = Join-Path "backups" $stamp
$part = Join-Path "backups" ".partial-$stamp"
$code = 0
try {
  # The clock can go back: never write into, or report, a backup that is already there (B-67).
  if (Test-Path -LiteralPath $out) { throw "$out already exists. Wait a second and try again." }
  $wasRunning = Invoke-Checked { docker compose ps -q app } # an app that was stopped on purpose stays stopped (B-68)
  New-Item -ItemType Directory $part -ErrorAction Stop | Out-Null
  Write-Host "Stopping app (no writes during the backup)..."
  try {
    Invoke-Checked { docker compose stop app }
    # cmd keeps the dump bytes unchanged (PowerShell 5.1 pipes re-encode binary output).
    Invoke-Checked { cmd /c "docker compose exec -T db pg_dump -U postgres -Fc geoassets > `"$part\db.dump`"" }
    $keys = Get-Sql "SELECT photo_key FROM assets WHERE photo_key IS NOT NULL ORDER BY 1"
    [IO.File]::WriteAllLines((Join-Path $root "$part\photo-keys.txt"), [string[]]@($keys))
    $counts = Get-Sql "SELECT json_build_object('assets',(SELECT count(*) FROM assets),'categories',(SELECT count(*) FROM categories),'users',(SELECT count(*) FROM users))"
    [IO.File]::WriteAllText((Join-Path $root "$part\counts.json"), "$counts`n")
    Invoke-Checked { docker compose run --rm --no-deps -T -v "${root}\${part}:/backup" --entrypoint node app /app/scripts/photos.mjs backup /backup/photo-keys.txt /data/photos /backup }
    if (Test-Path -LiteralPath $out) { throw "$out appeared during the backup." }
    Move-Item -LiteralPath $part -Destination $out -ErrorAction Stop
    Write-Host "Backup written to $out; rows: $counts"
  } catch {
    Write-Host "Backup FAILED; nothing kept. $_"
    $code = 1
  } finally {
    # The app must start again and the lock must go, whatever happens to the unfinished files (B-66).
    if (Test-Path -LiteralPath $part) {
      try { Remove-Item -LiteralPath $part -Recurse -Force -Confirm:$false -ErrorAction Stop }
      catch { Write-Host "Delete the unfinished folder $part by hand."; $code = 1 }
    }
    # The finished backup is kept whatever happens from here on.
    if ($wasRunning) {
      Write-Host "Starting app..."
      docker compose start app | Out-Null
      if ($LASTEXITCODE -ne 0) { Write-Host "The app could not be started."; $code = 1 }
    }
  }
  if (Test-Path -LiteralPath $out) {
    # Proposed retention for local use: the last 7 complete backups. Other folders are never touched.
    $complete = Get-ChildItem backups -Directory | Where-Object {
      $_.Name -match '^\d{8}-\d{6}$' -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -and
      (Test-Path -LiteralPath (Join-Path $_.FullName "manifest.json"))
    }
    # Never the new one, if the clock went back (B-67).
    $complete | Sort-Object Name | Select-Object -SkipLast 7 | Where-Object { $_.Name -ne $stamp } | ForEach-Object {
      Write-Host "Removing old backup $($_.Name)"
      try { Remove-Item -LiteralPath $_.FullName -Recurse -Force -Confirm:$false -ErrorAction Stop }
      catch { Write-Host "Could not remove $($_.Exception.Message)"; $code = 1 }
    }
  }
} catch {
  Write-Host "$_"
  $code = 1
} finally {
  Remove-Item -LiteralPath $lock -Force -Confirm:$false
}
exit $code
