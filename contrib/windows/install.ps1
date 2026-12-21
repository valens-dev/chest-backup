param(
  [string]$InstallDir = (Join-Path $env:LOCALAPPDATA "Programs\chest-backup"),
  [string]$ConfigDir = (Join-Path $env:APPDATA "chest-backup"),
  [string]$DataDir = (Join-Path $env:LOCALAPPDATA "chest-backup"),
  [switch]$NoBuild,
  [switch]$NoStartup,
  [switch]$NoStart
)

$ErrorActionPreference = "Stop"

function Require-Command([string]$Name) {
  $command = Get-Command $Name -ErrorAction SilentlyContinue
  if (-not $command) {
    throw "'$Name' was not found on PATH. Install it first and reopen PowerShell."
  }
  return $command
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path

$bun = Require-Command "bun"

if (-not $NoBuild) {
  $pnpm = Require-Command "pnpm"
  Write-Host "Installing dependencies and building Chest-Backup..."
  Push-Location $repoRoot
  try {
    & $pnpm.Source install --frozen-lockfile --ignore-scripts
    if ($LASTEXITCODE -ne 0) { throw "pnpm install failed" }
    & $pnpm.Source build
    if ($LASTEXITCODE -ne 0) { throw "pnpm build failed" }
  } finally {
    Pop-Location
  }
}

if (-not (Test-Path (Join-Path $repoRoot "packages\api\dist\index.js"))) {
  throw "Built API bundle not found. Run without -NoBuild or run 'pnpm build' first."
}

Write-Host "Installing Chest-Backup to $InstallDir..."
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir "packages\api\dist") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir "packages\web") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir "bin") | Out-Null

Copy-Item -LiteralPath (Join-Path $repoRoot "packages\api\dist\index.js") -Destination (Join-Path $InstallDir "packages\api\dist\index.js") -Force
Copy-Item -LiteralPath (Join-Path $repoRoot "packages\api\package.json") -Destination (Join-Path $InstallDir "packages\api\package.json") -Force
$webDistTarget = Join-Path $InstallDir "packages\web\dist"
if (Test-Path -LiteralPath $webDistTarget) {
  Remove-Item -LiteralPath $webDistTarget -Recurse -Force
}
Copy-Item -LiteralPath (Join-Path $repoRoot "packages\web\dist") -Destination $webDistTarget -Recurse -Force
Get-ChildItem -Path (Join-Path $repoRoot "bin\*") -Include "chest-backup.ps1", "chest-backup.cmd", "chest-backup.vbs", "chest-backup-stop.ps1", "chest-backup-tray.ps1", "chest-backup-tray.vbs", "install-service.ps1", "uninstall-service.ps1" |
  ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $InstallDir "bin\$($_.Name)") -Force }

foreach ($file in @("package.json", "chest-backup.default.json", "chest-backup.json.example", ".env.default", ".env.example", "LICENSE")) {
  $source = Join-Path $repoRoot $file
  if (Test-Path -LiteralPath $source) {
    Copy-Item -LiteralPath $source -Destination (Join-Path $InstallDir $file) -Force
  }
}

$cpuFeatures = Get-ChildItem -Path (Join-Path $repoRoot "node_modules\.pnpm") -Filter "cpu-features@*" -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
if ($cpuFeatures) {
  $source = Join-Path $cpuFeatures.FullName "node_modules\cpu-features"
  if (Test-Path -LiteralPath $source) {
    $target = Join-Path $InstallDir "node_modules\cpu-features"
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
    Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
  }
}

New-Item -ItemType Directory -Force -Path $ConfigDir | Out-Null
New-Item -ItemType Directory -Force -Path $DataDir | Out-Null

$configPath = Join-Path $ConfigDir "chest-backup.json"
if (-not (Test-Path -LiteralPath $configPath)) {
  Copy-Item -LiteralPath (Join-Path $InstallDir "chest-backup.default.json") -Destination $configPath -Force
}

$envPath = Join-Path $ConfigDir ".env"
if (-not (Test-Path -LiteralPath $envPath)) {
  Copy-Item -LiteralPath (Join-Path $InstallDir ".env.default") -Destination $envPath -Force
}

$binDir = Join-Path $InstallDir "bin"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if (-not $userPath) { $userPath = "" }
if (($userPath -split ";") -notcontains $binDir) {
  $newPath = if ($userPath) { "$userPath;$binDir" } else { $binDir }
  [Environment]::SetEnvironmentVariable("Path", $newPath, "User")
  Write-Host "Added $binDir to your user PATH (open a new terminal to use 'chest-backup')."
}

if (-not $NoStartup) {
  $startupDir = [Environment]::GetFolderPath("Startup")
  $shortcutPath = Join-Path $startupDir "chest-backup.lnk"
  $shell = New-Object -ComObject WScript.Shell
  $shortcut = $shell.CreateShortcut($shortcutPath)
  $shortcut.TargetPath = "powershell.exe"
  $shortcut.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$InstallDir\bin\chest-backup.ps1`""
  $shortcut.WorkingDirectory = $InstallDir
  $shortcut.WindowStyle = 7
  $shortcut.Save()
  Write-Host "Chest-Backup will start automatically at login."
}

if (-not $NoStart) {
  Start-Process -FilePath "powershell.exe" -WindowStyle Hidden -ArgumentList @(
    "-NoProfile", "-WindowStyle", "Hidden", "-ExecutionPolicy", "Bypass",
    "-File", "`"$InstallDir\bin\chest-backup.ps1`""
  ) -WorkingDirectory $InstallDir
  Write-Host "Chest-Backup started."
}

Write-Host ""
Write-Host "Chest-Backup installed successfully."
Write-Host "  Web UI:  http://localhost:5199"
Write-Host "  Config:  $configPath"
Write-Host "  Data:    $DataDir"
Write-Host "  Stop:    stop the powershell/bun process running $InstallDir"
