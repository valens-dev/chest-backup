param(
  [Parameter(Mandatory = $true)][string]$InstallDir,
  [Parameter(Mandatory = $true)][string]$ConfigPath,
  [Parameter(Mandatory = $true)][string]$DataDir
)

$ErrorActionPreference = "Stop"

$nssm = Join-Path $InstallDir "runtime\nssm.exe"
$bun = Join-Path $InstallDir "runtime\bun.exe"
$apiEntry = Join-Path $InstallDir "packages\api\dist\index.js"
$webDist = Join-Path $InstallDir "packages\web\dist"
$serviceName = "ChestBackup"

if (-not (Test-Path -LiteralPath $nssm)) { throw "NSSM not found at $nssm" }
if (-not (Test-Path -LiteralPath $bun)) { throw "Bun runtime not found at $bun" }
if (-not (Test-Path -LiteralPath $apiEntry)) { throw "API bundle not found at $apiEntry" }

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $ConfigPath) | Out-Null

& $nssm stop $serviceName 2>$null | Out-Null
& $nssm remove $serviceName confirm 2>$null | Out-Null

& $nssm install $serviceName $bun $apiEntry
if ($LASTEXITCODE -ne 0) { throw "Failed to create Windows service" }

& $nssm set $serviceName AppDirectory $InstallDir
& $nssm set $serviceName DisplayName "Chest-Backup"
& $nssm set $serviceName Description "Chest-Backup web UI and backup daemon"
& $nssm set $serviceName Start SERVICE_AUTO_START
& $nssm set $serviceName AppEnvironmentExtra "CHEST_CONFIG_PATH=$ConfigPath" "CHEST_DATA_DIR=$DataDir" "WEB_DIST_PATH=$webDist" "LOG_LEVEL=info" "API_HOST=127.0.0.1" "API_PORT=5199"
& $nssm set $serviceName AppStdout (Join-Path $DataDir "service.log")
& $nssm set $serviceName AppStderr (Join-Path $DataDir "service.log")
& $nssm set $serviceName AppRotateFiles 1
& $nssm set $serviceName AppRotateOnline 1
& $nssm set $serviceName AppExit Default Restart
& $nssm set $serviceName AppRestartDelay 5000

& $nssm start $serviceName
if ($LASTEXITCODE -ne 0) { throw "Failed to start Chest-Backup Windows service" }
