import { readFileSync, writeFileSync, statSync, mkdirSync } from "node:fs"
import { resolve } from "node:path"
import { stableId } from "@chest-backup/shared"
import { defaultConfigPath, defaultDataDir } from "@core/utils/platform"
import type { CachedConfig, ConfigFile } from "../../types/store"

const CONFIG_PATH = defaultConfigPath()
const DATA_DIR = defaultDataDir()
mkdirSync(DATA_DIR, { recursive: true })
const BACKUP_HISTORY_PATH = resolve(DATA_DIR, "backup-history.json")

let cachedConfig: CachedConfig | null = null

const getConfig = (): CachedConfig => {
  const st = statSync(CONFIG_PATH)
  if (cachedConfig && cachedConfig.mtime === st.mtimeMs) return cachedConfig
  const raw = readFileSync(CONFIG_PATH, "utf-8")
  const config = JSON.parse(raw) as ConfigFile
  cachedConfig = { config, mtime: st.mtimeMs, raw }
  return cachedConfig
}

const writeConfig = (config: ConfigFile): void => {
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + "\n")
  cachedConfig = null
}

const now = (): string => new Date().toISOString()

export { getConfig, writeConfig, stableId, now, CONFIG_PATH, DATA_DIR, BACKUP_HISTORY_PATH }
