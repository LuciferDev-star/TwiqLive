# Free port 8000 (stuck uvicorn / python from Live OI)
$ErrorActionPreference = "Continue"
$port = 8000

function Get-ListenersOnPort([int]$listenPort) {
  $found = @()
  try {
    $found += @(
      Get-NetTCPConnection -LocalPort $listenPort -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique
    )
  } catch { }

  $netstat = netstat -ano 2>$null | Select-String ":$listenPort\s+.*LISTENING"
  foreach ($line in $netstat) {
    if ($line -match '\s+(\d+)\s*$') {
      $found += [int]$Matches[1]
    }
  }
  $found | Where-Object { $_ -gt 0 } | Select-Object -Unique
}

function Stop-ProcessSafe([int]$procId) {
  $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
  if (-not $proc) {
    Write-Host "PID $procId not running (netstat may be stale)."
    return $false
  }
  Write-Host "Stopping PID $procId ($($proc.ProcessName))..."
  Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 400
  if (Get-Process -Id $procId -ErrorAction SilentlyContinue) {
    # Native exe; avoid PowerShell treating stderr as a terminating error
    $null = cmd.exe /c "taskkill /F /PID $procId 2>nul"
  }
  return -not (Get-Process -Id $procId -ErrorAction SilentlyContinue)
}

function Stop-UvicornPythonProcesses() {
  $stopped = 0
  Get-CimInstance Win32_Process -Filter "Name = 'python.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match "uvicorn" -and $_.CommandLine -match "app\.main:app" } |
    ForEach-Object {
      Write-Host "Stopping uvicorn python (PID $($_.ProcessId))..."
      Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
      $stopped++
    }
  return $stopped
}

$pids = Get-ListenersOnPort $port

if ($pids) {
  foreach ($procId in $pids) {
    [void](Stop-ProcessSafe $procId)
  }
}

# Fallback when netstat shows a ghost PID
[void](Stop-UvicornPythonProcesses)

Start-Sleep -Seconds 2
$still = Get-ListenersOnPort $port

if ($still) {
  Write-Host ""
  Write-Host "Port $port is still in use (PIDs: $($still -join ', '))."
  Write-Host "Try:"
  Write-Host "  1. Close terminals that ran Live OI / uvicorn"
  Write-Host "  2. Task Manager -> end 'Python' processes"
  Write-Host "  3. Run this script again as Administrator"
  exit 1
}

Write-Host "Port $port is free."
exit 0
