# chest-backup

A full-stack backup management system to schedule and monitor backups of files, Docker containers, PostgreSQL, and SQLite databases from a web dashboard or CLI.

## Features

- **Sources**: file paths, SQLite (host or container), PostgreSQL (host or container), container volumes
- **Destinations**: local filesystem and SFTP, with per-destination retention
- **Scheduling**: cron-driven runs, plus manual runs from the dashboard or API
- **Activity screen**: every run and log line in one place, with live streaming
- **Restore**: browse any snapshot and restore files, PostgreSQL/SQLite dumps (imported straight into the database) or container volumes, with a diff preview against the current state and an optional pre-restore backup
- **Notifications**: Discord alerts on backup success/failure
- **Dry-run mode**: validate configuration without running backups
- **Environment variable interpolation**: reference secrets from `.env` in config
- **Web dashboard and API server**: both share the same backup engine

## Screenshots

### Dashboard
![Dashboard](https://raw.githubusercontent.com/valens-dev/chest-backup/main/docs/screenshots/dashboard.png)

### Sources
![Sources](https://raw.githubusercontent.com/valens-dev/chest-backup/main/docs/screenshots/sources.png)

### Destinations
![Destinations](https://raw.githubusercontent.com/valens-dev/chest-backup/main/docs/screenshots/destinations.png)

### Activity
![Activity](https://raw.githubusercontent.com/valens-dev/chest-backup/main/docs/screenshots/activity.png)

### Restore
![Restore](https://raw.githubusercontent.com/valens-dev/chest-backup/main/docs/screenshots/restore.png)

### Settings
![Settings](https://raw.githubusercontent.com/valens-dev/chest-backup/main/docs/screenshots/settings.png)

### Add source / Add destination
![Add source and destination](https://raw.githubusercontent.com/valens-dev/chest-backup/main/docs/screenshots/forms.png)

## Architecture

```
packages/api    # Hono API server (Bun): orchestration, scheduling, run history
packages/core   # Backup engine: sources, destinations, incremental sync, retention, restore
packages/daemon # CLI entry point: daemon, one-off runs, dry-run
packages/web    # React + Vite frontend: dashboard, activity, restore, config editor
packages/shared # Types shared across packages
```

## Quick Start

```bash
pnpm install
cp chest-backup.json.example chest-backup.json   # define sources, destinations, schedule
cp .env.example .env                             # set secrets

pnpm dev          # API on :5199 + Vite dev server on :3000
pnpm start        # run the daemon (honours the `schedule` cron expression)
pnpm start -- --run-now    # one-off backup
pnpm start -- --dry-run    # validate config only
```

`pnpm dev` proxies `/api` to `http://localhost:5199`; override with `API_PROXY_TARGET` and `WEB_PORT`.

### Systemd user service

```bash
systemctl --user link /usr/lib/systemd/user/chest-backup.service
systemctl --user enable --now chest-backup
```

### Windows

Download and run the setup wizard `ChestBackup-Setup-<version>.exe` from [GitHub Releases](https://github.com/valens-dev/chest-backup/releases). It bundles the Bun runtime, configures the app, and can install Chest-Backup as a Windows service with an optional tray icon. See [`contrib/windows/README.md`](contrib/windows/README.md) for details.

For a from-source PowerShell install (requires Bun on `PATH`):

```powershell
.\contrib\windows\install.ps1
```

## Configuration

`chest-backup.json` holds `schedule`, `retention`, `paths`, `sqlite`, `sources`, `exclude`, `destinations`, `bandwidthLimit` and `notifications`. See `chest-backup.json.example` for a fully commented template. `exclude` takes glob patterns (`**/cdn-cache/**`, `/data/drafts/**`, `*.log`) for files that are never uploaded or deleted. `bandwidthLimit` caps network transfers in KB/s (`0` = unlimited) so backups and restores don't saturate a slow connection; it is also editable in Settings → Network Bandwidth.

CLI flags: `--config <path>`, `--dry-run`, `--run-now`.

## API

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/backups` | List runs: `page`, `limit`, `status`, `trigger`, `destinationId`, `search`, `from`, `to`, `sort` |
| `GET` | `/api/backups/stats` | Aggregated stats for the same filter set |
| `GET` | `/api/backups/:id` | A single run (id or runId) |
| `GET` | `/api/backups/progress` | The active (or last finished) run |
| `GET` | `/api/backups/active` | The active run, or `null` |
| `POST` | `/api/backups/run` | Trigger a manual run |
| `GET` | `/api/logs` | List log entries: `level`, `levels`, `search`, `runId`, `since`, `page`, `limit` |
| `GET` | `/api/logs/stats` | Entry counts per level |
| `DELETE` | `/api/logs` | Clear the stored log file |
| `GET` | `/api/events/stream` | Server-Sent Events: `log` and `run` frames with keepalives |
| `GET` | `/api/restores/snapshots?destinationId=` | List snapshot periods for a destination |
| `GET` | `/api/restores/snapshots/:id/:period/files` | File tree of a snapshot |
| `GET` | `/api/restores/snapshots/:id/:period/targets` | Database dumps and container volumes available in a snapshot |
| `POST` | `/api/restores/plan` | Diff the snapshot against the current state: file status/size, database table/row/schema changes, or volume metadata (`mode`, `files`, `targetRoot`, `sourceId`, `database`) |
| `POST` | `/api/restores` | Start a restore job (`mode`: `files`/`database`/`volume`, `files`, `targetRoot`, `sourceId`, `database`, `overwrite`, `dryRun`, `safetyBackup`) |
| `GET` | `/api/restores/active` | The active restore job, or `null` |

### Environment

| Variable | Default | Description |
|---|---|---|
| `API_HOST` | `127.0.0.1` | API bind address |
| `API_PORT` | `5199` | API port |
| `CHEST_CONFIG_PATH` | `./chest-backup.json` if present, otherwise the platform user config dir | Path to config file |
| `CHEST_DATA_DIR` | `~/.local/share/chest-backup` (`%LOCALAPPDATA%\chest-backup` on Windows) | Where run history and logs are stored |
| `LOG_LEVEL` | `info` | Log verbosity (`debug`, `info`, `warn`, `error`) |

Run history and logs are stored under `CHEST_DATA_DIR` (`backup-history.json`, capped at 500 runs, and a rotated `logs.jsonl`). Pre-restore backups are written to `CHEST_DATA_DIR/restore-backups/<job-id>/` and are not cleaned up automatically.

Restore database dumps are imported with `pg_restore`/`psql` (creating the target database when needed) or by replacing the SQLite file. Container volume restores stop the container, write the files back to the volume path and start it again.

## Development

```bash
pnpm dev          # API + web dev servers
pnpm dev:api      # API only
pnpm dev:web      # web only
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint
pnpm build        # build all packages
```

## License

Private
