$ErrorActionPreference = "SilentlyContinue"

$installDir = Split-Path -Parent $PSScriptRoot
$nssm = Join-Path $installDir "runtime\nssm.exe"
$serviceName = "ChestBackup"

if (-not (Test-Path -LiteralPath $nssm)) { exit 0 }

& $nssm stop $serviceName 2>$null | Out-Null
& $nssm remove $serviceName confirm 2>$null | Out-Null

exit 0
