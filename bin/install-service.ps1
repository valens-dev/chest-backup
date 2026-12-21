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

function Invoke-Nssm {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$NssmArgs)
  $previous = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $nssm @NssmArgs 2>$null | Out-Null
    return $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previous
  }
}

if (Get-Service -Name $serviceName -ErrorAction SilentlyContinue) {
  [void](Invoke-Nssm stop $serviceName)
  [void](Invoke-Nssm remove $serviceName confirm)
  Start-Sleep -Milliseconds 500
}

if ((Invoke-Nssm install $serviceName $bun $apiEntry) -ne 0) { throw "Failed to create Windows service" }

$settings = @(
  @("AppDirectory", $InstallDir),
  @("DisplayName", "Chest-Backup"),
  @("Description", "Chest-Backup web UI and backup daemon"),
  @("Start", "SERVICE_AUTO_START"),
  @("AppEnvironmentExtra", "CHEST_CONFIG_PATH=$ConfigPath", "CHEST_DATA_DIR=$DataDir", "WEB_DIST_PATH=$webDist", "LOG_LEVEL=info", "API_HOST=127.0.0.1", "API_PORT=5199"),
  @("AppStdout", (Join-Path $DataDir "service.log")),
  @("AppStderr", (Join-Path $DataDir "service.log")),
  @("AppRotateFiles", "1"),
  @("AppRotateOnline", "1"),
  @("AppExit", "Default", "Restart"),
  @("AppRestartDelay", "5000")
)

foreach ($setting in $settings) {
  if ((Invoke-Nssm set $serviceName @setting) -ne 0) {
    throw "Failed to configure Windows service: $($setting -join ' ')"
  }
}

Set-ItemProperty `
  -Path "HKLM:\SYSTEM\CurrentControlSet\Services\$serviceName\Parameters" `
  -Name AppParameters `
  -Value ('"' + $apiEntry + '"') `
  -Type String

if ((Invoke-Nssm start $serviceName) -ne 0) { throw "Failed to start Chest-Backup Windows service" }
