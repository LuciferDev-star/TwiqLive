# Run from live-oi-app folder: .\scripts\start-live-oi.ps1
$ErrorActionPreference = "Stop"
$liveOiRoot = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $liveOiRoot "backend"
$envFile = Join-Path $backend ".env"

if (-not (Test-Path $envFile)) {
  Write-Host ""
  Write-Host "Missing backend\.env - add DHANHQ_APP_ID, DHANHQ_APP_SECRET, DHANHQ_CLIENT_ID."
  Write-Host "See ..\RUN_LOCALLY.md"
  Write-Host ""
  exit 1
}

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
  Write-Host "Install Python 3 from https://www.python.org/downloads/"
  exit 1
}

Set-Location $backend

if (-not (Test-Path ".venv")) {
  Write-Host "Creating Python virtual environment..."
  python -m venv .venv
}

# Keep dependencies up-to-date when requirements.txt changes (pyotp, etc.).
.\.venv\Scripts\pip install -r requirements.txt -q

# Required on Windows for Asia/Kolkata timezone
.\.venv\Scripts\pip install tzdata -q

$stopScript = Join-Path $PSScriptRoot "stop-live-oi.ps1"
if (Test-Path $stopScript) {
  $prevEap = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & $stopScript
  $stopExit = $LASTEXITCODE
  $ErrorActionPreference = $prevEap
  if ($stopExit -ne 0) {
    Write-Host "Fix port 8000 first, then run this script again."
    exit 1
  }
}

Write-Host ""
Write-Host "Live OI API: http://localhost:8000"
Write-Host "Health:      http://localhost:8000/health"
Write-Host "Dhan login:  http://localhost:8000/api/auth/dhan/login"
Write-Host ""

.\.venv\Scripts\python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
