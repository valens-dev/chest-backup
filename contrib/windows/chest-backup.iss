; Chest-Backup Windows installer (Inno Setup)
#define MyAppName "Chest-Backup"
#define MyAppPublisher "valens-dev"
#define MyAppUrl "https://github.com/valens-dev/chest-backup"
#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif

[Setup]
AppId={{8E8B42D6-4E1B-4A40-A9D8-05D9F6C7B6A1}
AppName={#MyAppName}
AppVersion={#AppVersion}
AppVerName={#MyAppName} {#AppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppUrl}
AppSupportURL={#MyAppUrl}
AppUpdatesURL={#MyAppUrl}/releases
VersionInfoVersion={#AppVersion}
DefaultDirName={autopf}\ChestBackup
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=out
OutputBaseFilename=ChestBackup-Setup-{#AppVersion}
SetupIconFile=..\..\packages\web\public\favicon.ico
UninstallDisplayIcon={app}\favicon.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
LicenseFile=..\..\LICENSE
CloseApplications=yes
RestartApplications=no
UsePreviousAppDir=yes
UsedUserAreasWarning=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "service"; Description: "Install as a Windows service (starts at boot, recommended)"; GroupDescription: "Startup mode:"
Name: "startup"; Description: "Start automatically when I sign in (only if not using the service)"; GroupDescription: "Startup mode:"; Flags: unchecked
Name: "tray"; Description: "Show the Chest-Backup tray icon at sign-in and in the Start menu"; GroupDescription: "Tray icon:"
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Dirs]
Name: "{localappdata}\chest-backup"; Flags: uninsneveruninstall

[Files]
Source: "runtime\bun.exe"; DestDir: "{app}\runtime"; Flags: ignoreversion
Source: "runtime\nssm.exe"; DestDir: "{app}\runtime"; Flags: ignoreversion
Source: "..\..\packages\api\dist\index.js"; DestDir: "{app}\packages\api\dist"; Flags: ignoreversion
Source: "..\..\packages\api\package.json"; DestDir: "{app}\packages\api"; Flags: ignoreversion
Source: "..\..\packages\web\dist\*"; DestDir: "{app}\packages\web\dist"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\..\package.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\chest-backup.default.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\chest-backup.json.example"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\.env.default"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\packages\web\public\favicon.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\bin\chest-backup.ps1"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\bin\chest-backup.cmd"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\bin\chest-backup.vbs"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\bin\chest-backup-stop.ps1"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\bin\chest-backup-tray.ps1"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\bin\chest-backup-tray.vbs"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\bin\install-service.ps1"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\bin\uninstall-service.ps1"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\..\chest-backup.default.json"; DestDir: "{userappdata}\chest-backup"; DestName: "chest-backup.json"; Flags: uninsneveruninstall onlyifdoesntexist ignoreversion
Source: "..\..\.env.default"; DestDir: "{userappdata}\chest-backup"; DestName: ".env"; Flags: uninsneveruninstall onlyifdoesntexist ignoreversion

[Icons]
Name: "{autoprograms}\Chest-Backup"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\bin\chest-backup.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\favicon.ico"; Comment: "Chest-Backup web UI and backup daemon"
Name: "{autoprograms}\Chest-Backup CLI"; Filename: "{app}\bin\chest-backup.cmd"; WorkingDir: "{app}"; IconFilename: "{app}\favicon.ico"; Comment: "Chest-Backup command line"
Name: "{autoprograms}\Chest-Backup Web UI"; Filename: "http://localhost:5199"; IconFilename: "{app}\favicon.ico"; Comment: "Open the Chest-Backup web interface"
Name: "{autoprograms}\Chest-Backup Tray"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\bin\chest-backup-tray.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\favicon.ico"; Comment: "Show the Chest-Backup tray icon"; Tasks: tray
Name: "{autoprograms}\Uninstall Chest-Backup"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Chest-Backup"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\bin\chest-backup.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\favicon.ico"; Comment: "Chest-Backup web UI and backup daemon"; Tasks: desktopicon
Name: "{userstartup}\Chest-Backup"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\bin\chest-backup.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\favicon.ico"; Comment: "Start Chest-Backup"; Tasks: startup
Name: "{userstartup}\Chest-Backup Tray"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\bin\chest-backup-tray.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\favicon.ico"; Comment: "Show the Chest-Backup tray icon"; Tasks: tray

[Run]
Filename: "{sys}\wscript.exe"; Parameters: """{app}\bin\chest-backup-tray.vbs"""; WorkingDir: "{app}"; Description: "Show Chest-Backup tray icon"; Flags: nowait postinstall skipifsilent; Tasks: tray
Filename: "{sys}\wscript.exe"; Parameters: """{app}\bin\chest-backup.vbs"""; WorkingDir: "{app}"; Description: "Launch Chest-Backup"; Flags: nowait postinstall skipifsilent; Check: ManualLaunchAllowed

[Code]
procedure StopRunningApp();
var
  ResultCode: Integer;
  StopScript: String;
  RemoveServiceScript: String;
begin
  StopScript := ExpandConstant('{app}\bin\chest-backup-stop.ps1');
  if FileExists(StopScript) then
    Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), '-NoProfile -ExecutionPolicy Bypass -File "' + StopScript + '"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  RemoveServiceScript := ExpandConstant('{app}\bin\uninstall-service.ps1');
  if FileExists(RemoveServiceScript) then
    Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), '-NoProfile -ExecutionPolicy Bypass -File "' + RemoveServiceScript + '"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

function ManualLaunchAllowed(): Boolean;
begin
  Result := not WizardIsTaskSelected('service');
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  StopRunningApp();
  Result := '';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode: Integer;
  Params: String;
begin
  if (CurStep = ssPostInstall) and WizardIsTaskSelected('service') then
  begin
    Params := '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{app}\bin\install-service.ps1') + '" -InstallDir "' + ExpandConstant('{app}') + '" -ConfigPath "' + ExpandConstant('{userappdata}\chest-backup\chest-backup.json') + '" -DataDir "' + ExpandConstant('{localappdata}\chest-backup') + '"';
    if not Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), Params, '', SW_HIDE, ewWaitUntilTerminated, ResultCode) or (ResultCode <> 0) then
      RaiseException('Failed to install the Chest-Backup Windows service (exit code ' + IntToStr(ResultCode) + ').');
  end;
end;

function InitializeUninstall(): Boolean;
begin
  StopRunningApp();
  Result := True;
end;
