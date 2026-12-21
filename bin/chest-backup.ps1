param(
  [string]$ConfigPath = $env:CHEST_CONFIG_PATH,
  [string]$DataDir = $env:CHEST_DATA_DIR
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$installDir = Split-Path -Parent $scriptDir

if (-not $ConfigPath) {
  if ($env:CHEST_CONFIG_PATH) {
    $ConfigPath = $env:CHEST_CONFIG_PATH
  } elseif ($env:APPDATA) {
    $ConfigPath = Join-Path $env:APPDATA "chest-backup\chest-backup.json"
  } else {
    $ConfigPath = Join-Path $installDir "chest-backup.json"
  }
}

if (-not $DataDir) {
  if ($env:CHEST_DATA_DIR) {
    $DataDir = $env:CHEST_DATA_DIR
  } elseif ($env:LOCALAPPDATA) {
    $DataDir = Join-Path $env:LOCALAPPDATA "chest-backup"
  } else {
    $DataDir = Join-Path $installDir "data"
  }
}

$configDir = Split-Path -Parent $ConfigPath
$envFile = Join-Path $configDir ".env"

if (Test-Path $envFile) {
  foreach ($line in Get-Content -LiteralPath $envFile) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith("#")) { continue }
    $separator = $trimmed.IndexOf("=")
    if ($separator -le 0) { continue }
    $key = $trimmed.Substring(0, $separator).Trim()
    $value = $trimmed.Substring($separator + 1).Trim()
    if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
      $value = $value.Substring(1, $value.Length - 2)
    }
    if (-not [Environment]::GetEnvironmentVariable($key, "Process")) {
      [Environment]::SetEnvironmentVariable($key, $value, "Process")
    }
  }
}

$env:CHEST_CONFIG_PATH = $ConfigPath
$env:CHEST_DATA_DIR = $DataDir
if (-not $env:LOG_LEVEL) { $env:LOG_LEVEL = "info" }
if (-not $env:WEB_DIST_PATH) { $env:WEB_DIST_PATH = Join-Path $installDir "packages\web\dist" }
if (-not $env:API_HOST) { $env:API_HOST = "127.0.0.1" }
if (-not $env:API_PORT) { $env:API_PORT = "5199" }

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null

$apiEntry = Join-Path $installDir "packages\api\dist\index.js"
if (-not (Test-Path -LiteralPath $apiEntry)) {
  throw "Chest-Backup API bundle not found at $apiEntry. Reinstall the application."
}

$bundledBun = Join-Path $installDir "runtime\bun.exe"
$bun = if (Test-Path -LiteralPath $bundledBun) {
  $bundledBun
} else {
  $command = Get-Command bun -ErrorAction SilentlyContinue
  if (-not $command) {
    throw "Bun is not installed, not bundled, and not on PATH. Reinstall Chest-Backup or install Bun from https://bun.sh/docs/installation."
  }
  $command.Source
}

& $bun $apiEntry @args
exit $LASTEXITCODE
