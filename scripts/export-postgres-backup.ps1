# Non-destructive PostgreSQL backup script for transferring local data to the University Linux server
param(
  [string]$PgBinDir = "C:\Program Files\PostgreSQL\19\bin",
  [string]$DbHost = "localhost",
  [int]$DbPort = 5432,
  [string]$DbUser = "projecthub_user",
  [string]$DbName = "projecthub",
  [string]$OutputDir = "$PSScriptRoot\..\backups"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$dumpFile = Join-Path $OutputDir "projecthub_$timestamp.dump"

# Read password from Project-managment/.env if PGPASSWORD isn't already set
$envFile = Join-Path $PSScriptRoot "..\.env"
if (-not $env:PGPASSWORD -and (Test-Path $envFile)) {
  $line = Get-Content $envFile | Where-Object { $_ -match "^DATABASE_URL=" } | Select-Object -First 1
  if ($line -match "postgresql://[^:]+:([^@]+)@") {
    $env:PGPASSWORD = [uri]::UnescapeDataString($Matches[1])
  }
}

$pgDump = Join-Path $PgBinDir "pg_dump.exe"
if (-not (Test-Path $pgDump)) {
  throw "pg_dump.exe not found at $pgDump. Pass -PgBinDir with your PostgreSQL bin path."
}

Write-Host "Creating portable PostgreSQL backup at: $dumpFile"
& $pgDump -h $DbHost -p $DbPort -U $DbUser -d $DbName --format=custom --no-owner --no-privileges --file="$dumpFile"
if ($LASTEXITCODE -ne 0) {
  throw "pg_dump failed with exit code $LASTEXITCODE"
}

Write-Host "Backup complete! Transfer this file to your Linux server and restore with:"
Write-Host "  pg_restore --no-owner --no-privileges --dbname=`"$DbName`" $(Split-Path $dumpFile -Leaf)"
