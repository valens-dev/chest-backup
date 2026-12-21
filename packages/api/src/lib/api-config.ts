import { statSync } from "node:fs"
import { loadConfig } from "@core/config/loader"
import { defaultConfigPath } from "@core/utils/platform"
import { startDaemon } from "@core/daemon"
import { logger } from "@core/utils/logger"
import type { Config } from "@core/types/config"
import type { BackupProgressEvent, BackupResult } from "@core/types/index"
import { RunTrigger } from "@chest-backup/shared"
import { applyProgressEvent, completeRun, startRun, invalidateBackupCache, persistBackupResult } from "./progress"

let activeConfig: Config | null = null
let activeConfigPath: string | null = null
let activeConfigMtime = 0

const getActiveConfig = (): Config | null => {
  if (!activeConfigPath) return activeConfig

  try {
    const mtimeMs = statSync(activeConfigPath).mtimeMs
    if (mtimeMs !== activeConfigMtime) {
      activeConfig = loadConfig(activeConfigPath)
      activeConfigMtime = mtimeMs
      console.log("Chest-Backup config reloaded")
    }
  } catch (err) {
    logger.error({ err }, "failed to reload config, keeping last loaded state")
  }

  return activeConfig
}

const loadConfigForApi = (): void => {
  const configPath = process.env.CHEST_CONFIG_PATH

  try {
    activeConfig = loadConfig(configPath)
    activeConfigPath = configPath ?? defaultConfigPath()
    activeConfigMtime = statSync(activeConfigPath).mtimeMs
    console.log("Chest-Backup config loaded")
  } catch (err) {
    logger.fatal({ err }, "failed to load config")
    process.exit(1)
  }
}

const startScheduledRun = (event: BackupProgressEvent): void => {
  if (event.phase !== "run-start") return

  const config = getActiveConfig()
  startRun(
    event.runId ?? "",
    RunTrigger.Scheduled,
    (config?.destinations ?? []).filter((d) => !d.skip).map((d) => ({ id: d.id, name: d.name, path: d.path, type: d.type })),
    event.timestamp ?? "",
  )
}

const settleScheduledRun = (result: BackupResult): void => {
  completeRun(result)
  invalidateBackupCache()
  persistBackupResult(result)
}

const loadAndStartDaemon = async (): Promise<void> => {
  try {
    await startDaemon(settleScheduledRun, {
      onProgress: (event: BackupProgressEvent) => {
        startScheduledRun(event)
        applyProgressEvent(event)
      },
    })
    console.log("Chest-Backup daemon started")
  } catch (err) {
    logger.fatal({ err }, "failed to start daemon")
    process.exit(1)
  }
}

export { getActiveConfig, loadConfigForApi, loadAndStartDaemon }
