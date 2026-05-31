# Live OI FastAPI backend (port 8000) — delegates to live-oi-app/scripts
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
& (Join-Path $root "live-oi-app\scripts\start-live-oi.ps1")
exit $LASTEXITCODE
