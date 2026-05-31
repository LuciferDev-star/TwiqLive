# Start Redis for Live OI (required once per machine)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $root "live-oi-app")

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Host "Docker is not installed. Install Docker Desktop, or run Redis another way on port 6379."
  exit 1
}

docker compose up -d redis
Write-Host "Redis is running at localhost:6379"
