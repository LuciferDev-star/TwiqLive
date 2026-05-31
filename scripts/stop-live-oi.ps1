$root = Split-Path -Parent $PSScriptRoot
& (Join-Path $root "live-oi-app\scripts\stop-live-oi.ps1")
exit $LASTEXITCODE
