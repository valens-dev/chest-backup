import { existsSync, readdirSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { isAbsolute, join, parse, resolve } from "node:path"
import { logger } from "./logger"

const isWindows = process.platform === "win32"

const envValue = (name: string): string | undefined => {
  const value = process.env[name]
  return value && value.trim().length > 0 ? value : undefined
}

const expandHomePath = (value: string): string => {
  if (value === "~") return homedir()
  if (/^~[\\/]/.test(value)) return join(homedir(), value.slice(2))
  return value
}

const isPathLike = (value: string): boolean =>
  value.startsWith("~") || isAbsolute(value) || /^[A-Za-z]:[\\/]/.test(value) || value.startsWith("\\\\")

const userConfigDir = (): string =>
  isWindows ? envValue("APPDATA") ?? join(homedir(), "AppData", "Roaming") : envValue("XDG_CONFIG_HOME") ?? join(homedir(), ".config")

const userDataDir = (): string =>
  isWindows ? envValue("LOCALAPPDATA") ?? join(homedir(), "AppData", "Local") : envValue("XDG_DATA_HOME") ?? join(homedir(), ".local", "share")

const defaultConfigPath = (): string => {
  const configured = envValue("CHEST_CONFIG_PATH")
  if (configured) return resolve(expandHomePath(configured))
  const cwdConfig = resolve(process.cwd(), "chest-backup.json")
  return existsSync(cwdConfig) ? cwdConfig : join(userConfigDir(), "chest-backup", "chest-backup.json")
}

const defaultDataDir = (): string => {
  const configured = envValue("CHEST_DATA_DIR")
  return configured ? resolve(expandHomePath(configured)) : join(userDataDir(), "chest-backup")
}

const defaultTempDir = (): string => tmpdir()

const resolveTempDir = (tempDir?: string): string =>
  tempDir && tempDir.trim().length > 0 ? resolve(expandHomePath(tempDir.trim())) : defaultTempDir()

const defaultRestoreRoot = (): string => (isWindows ? parse(process.cwd()).root : "/")

const windowsPostgresCandidates = (executable: string): string[] => {
  const programFiles = envValue("ProgramFiles") ?? "C:\\Program Files"
  const pgRoot = join(programFiles, "PostgreSQL")
  try {
    return readdirSync(pgRoot)
      .filter((entry) => /^\d+(\.\d+)*$/.test(entry))
      .sort((a, b) => Number.parseFloat(b) - Number.parseFloat(a))
      .map((version) => join(pgRoot, version, "bin", executable))
  } catch (err) {
    logger.debug({ pgRoot, err }, "failed to discover PostgreSQL install directory")
    return []
  }
}

const unixPostgresCandidates = (executable: string): string[] => [
  ...[19, 18, 17, 16].map((version) => `/usr/lib/postgresql/${String(version)}/bin/${executable}`),
  `/usr/local/bin/${executable}`,
  `/usr/bin/${executable}`,
]

const postgresToolCandidates = (name: string): string[] => {
  const executable = isWindows ? `${name}.exe` : name
  const customDir = envValue("CHEST_PG_BIN_DIR") ?? envValue("PG_BIN_DIR")
  const custom = customDir ? [join(expandHomePath(customDir), executable)] : []
  return [...custom, ...(isWindows ? windowsPostgresCandidates(executable) : unixPostgresCandidates(executable))]
}

const resolvePostgresTool = (name: string): string => postgresToolCandidates(name).find(existsSync) ?? name

export {
  isWindows,
  expandHomePath,
  isPathLike,
  defaultConfigPath,
  defaultDataDir,
  defaultTempDir,
  resolveTempDir,
  defaultRestoreRoot,
  resolvePostgresTool,
}
