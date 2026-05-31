# Twiq Node backend (port 5000)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $root "backend-app")

if (-not (Test-Path ".env")) {
  Write-Host "Create backend-app\.env first (MongoDB, Dhan, etc.)."
  exit 1
}

Write-Host "Twiq API: http://localhost:5000"
npm run dev
