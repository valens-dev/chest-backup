# Chest-Backup on Windows

## Installer (recommended)

Download `ChestBackup-Setup-<version>.exe` from the
[GitHub releases page](https://github.com/valens-dev/chest-backup/releases) and
run the setup wizard.

The wizard:

- Installs to `C:\Program Files\ChestBackup` with the bundled Bun runtime (no separate Bun install needed).
- Creates config in `%APPDATA%\chest-backup\chest-backup.json` and `%APPDATA%\chest-backup\.env`.
- Stores logs and run history in `%LOCALAPPDATA%\chest-backup`.
- Offers to install a **Windows service** (`ChestBackup`, starts at boot), or user sign-in startup instead.
- Optionally adds desktop / Start Menu shortcuts and a **system tray icon** with quick actions:
  - Open web UI
  - Start / restart Chest-Backup
  - Open config folder
  - Close tray icon

The tray icon starts automatically at sign-in when selected and shows whether the
app is running. The service writes logs to `%LOCALAPPDATA%\chest-backup\service.log`.

Open <http://localhost:5199> to configure sources, destinations, schedule and bandwidth limits.

## Optional external tools

- Docker Desktop (container-based sources: `postgres-container`, `sqlite-container`, `container-volume`)
- PostgreSQL command-line tools (`psql`, `pg_dump`, `pg_restore`, `createdb`) for `postgres` sources
- OpenSSH client (optional, only for SFTP free-space estimates)

Host SQLite backups use Bun's built-in SQLite driver and do not need a `sqlite3` binary.
PostgreSQL tools are discovered from `CHEST_PG_BIN_DIR`, `PG_BIN_DIR`,
`C:\Program Files\PostgreSQL\<version>\bin`, then `PATH`.

## Build installer locally

Requires [Inno Setup 6](https://jrsoftware.org/isinfo.php), Bun, pnpm and NSSM
(`nssm.exe` placed in `contrib\windows\runtime\`). The
`.github/workflows/release.yml` workflow does this automatically on tag pushes.

## Install from source (alternative)

From a PowerShell window in the repository root:

```powershell
.\contrib\windows\install.ps1
```

This builds from source, installs under `%LOCALAPPDATA%\Programs\chest-backup`, and requires Bun on `PATH`.
Use `-NoStartup` or `-NoStart` to skip sign-in startup or launching after install.
Uninstall with `.\contrib\windows\uninstall.ps1` (`-RemoveData` also removes config and history).
