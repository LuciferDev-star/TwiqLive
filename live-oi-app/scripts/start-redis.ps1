# Run from live-oi-app folder: .\scripts\start-redis.ps1
$ErrorActionPreference = "Stop"
$liveOiRoot = Split-Path -Parent $PSScriptRoot
Set-Location $liveOiRoot

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Host "Install Docker Desktop, or run Redis on port 6379 another way."
  exit 1
}

docker compose up -d redis
Write-Host "Redis is running at localhost:6379"
