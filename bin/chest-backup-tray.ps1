$ErrorActionPreference = "SilentlyContinue"

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$installDir = Split-Path -Parent $scriptDir
$url = "http://localhost:5199"
$healthUrl = "$url/api/system/health"
$iconPath = Join-Path $installDir "favicon.ico"
$configDir = if ($env:APPDATA) { Join-Path $env:APPDATA "chest-backup" } else { $installDir }
$serviceName = "ChestBackup"

$icon = if (Test-Path -LiteralPath $iconPath) {
  New-Object System.Drawing.Icon($iconPath)
} else {
  [System.Drawing.SystemIcons]::Application
}

$notify = New-Object System.Windows.Forms.NotifyIcon
$notify.Icon = $icon
$notify.Text = "Chest-Backup"
$notify.Visible = $true

function Test-ChestBackup {
  try {
    $response = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 2
    return $response.StatusCode -eq 200
  } catch {
    return $false
  }
}

function Update-TrayState {
  $running = Test-ChestBackup
  $notify.Text = if ($running) { "Chest-Backup - running" } else { "Chest-Backup - stopped" }
  $notify.Icon = $icon
}

function Start-ManualApp {
  $script = Join-Path $scriptDir "chest-backup.vbs"
  if (Test-Path -LiteralPath $script) {
    Start-Process -FilePath "wscript.exe" -ArgumentList "`"$script`"" -WorkingDirectory $installDir -WindowStyle Hidden
  }
}

function Restart-ChestBackup {
  $service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
  if ($service) {
    Start-Process -FilePath "powershell.exe" -Verb RunAs -WindowStyle Hidden -ArgumentList "-NoProfile -ExecutionPolicy Bypass -Command `"Stop-Service -Name $serviceName -Force -ErrorAction SilentlyContinue; Start-Service -Name $serviceName`""
    return
  }
  $stopScript = Join-Path $scriptDir "chest-backup-stop.ps1"
  if (Test-Path -LiteralPath $stopScript) {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $stopScript
  }
  Start-ManualApp
}

$menu = New-Object System.Windows.Forms.ContextMenuStrip
$openItem = $menu.Items.Add("Open Chest-Backup")
$openItem.Add_Click({ Start-Process $url })
$restartItem = $menu.Items.Add("Start / Restart Chest-Backup")
$restartItem.Add_Click({ Restart-ChestBackup })
$configItem = $menu.Items.Add("Open config folder")
$configItem.Add_Click({ Start-Process explorer.exe $configDir })
$menu.Items.Add("-") | Out-Null
$exitItem = $menu.Items.Add("Close tray icon")
$exitItem.Add_Click({
  $notify.Visible = $false
  $notify.Dispose()
  [System.Windows.Forms.Application]::Exit()
})

$notify.ContextMenuStrip = $menu
$notify.Add_DoubleClick({ Start-Process $url })
$notify.Add_BalloonTipClicked({ Start-Process $url })

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 5000
$timer.Add_Tick({ Update-TrayState })
$timer.Start()

Update-TrayState

[System.Windows.Forms.Application]::Run()
