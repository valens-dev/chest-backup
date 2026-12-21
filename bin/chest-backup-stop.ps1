$ErrorActionPreference = "SilentlyContinue"

$installDir = Split-Path -Parent $PSScriptRoot
$markers = @($installDir, $env:CHEST_INSTALL_DIR) | Where-Object { $_ }

$processes = Get-CimInstance Win32_Process |
  Where-Object {
    $process = $_
    $process.ProcessId -ne $PID -and
    $process.Name -notmatch '^(unins|_unins|ChestBackup-Setup)' -and
    $process.CommandLine -and
    (($markers | Where-Object { $process.CommandLine.Contains($_) }).Count -gt 0)
  }

foreach ($process in $processes) {
  Stop-Process -Id $process.ProcessId -Force
}

Start-Sleep -Milliseconds 400
exit 0
