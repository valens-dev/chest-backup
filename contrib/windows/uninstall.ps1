param(
  [string]$InstallDir = (Join-Path $env:LOCALAPPDATA "Programs\chest-backup"),
  [string]$ConfigDir = (Join-Path $env:APPDATA "chest-backup"),
  [string]$DataDir = (Join-Path $env:LOCALAPPDATA "chest-backup"),
  [switch]$RemoveData
)

$ErrorActionPreference = "Stop"

Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -and $_.CommandLine.Contains($InstallDir) } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

$shortcutPath = Join-Path ([Environment]::GetFolderPath("Startup")) "chest-backup.lnk"
if (Test-Path -LiteralPath $shortcutPath) {
  Remove-Item -LiteralPath $shortcutPath -Force
}

$binDir = Join-Path $InstallDir "bin"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath) {
  $parts = $userPath -split ";" | Where-Object { $_ -and $_ -ne $binDir }
  [Environment]::SetEnvironmentVariable("Path", ($parts -join ";"), "User")
}

if (Test-Path -LiteralPath $InstallDir) {
  Remove-Item -LiteralPath $InstallDir -Recurse -Force
}

if ($RemoveData) {
  foreach ($dir in @($ConfigDir, $DataDir)) {
    if ($dir -and (Test-Path -LiteralPath $dir)) {
      Remove-Item -LiteralPath $dir -Recurse -Force
    }
  }
}

Write-Host "Chest-Backup uninstalled."
