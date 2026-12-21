import { RetentionMode } from "@core/types/config"
import type { DestinationType, RestoreMode, RestoreOptions, Source } from "@chest-backup/shared"

interface RestoreJobOptions extends RestoreOptions {
  mode: RestoreMode
  sourceId?: string
  database?: string
  safetyBackup: boolean
}

interface CachedConfig {
  config: ConfigFile
  mtime: number
  raw: string
}

interface ConfigDestination {
  type: DestinationType
  path: string
  [key: string]: unknown
}

interface ConfigDiscord {
  webhookUrl?: string
}

interface ConfigNotifications {
  discord?: ConfigDiscord
}

interface ConfigFile {
  schedule?: string
  retention?: number
  retentionMode?: RetentionMode
  tempDir?: string
  bandwidthLimit?: number
  paths?: string[]
  sqlite?: string[]
  exclude?: string[]
  sources?: Array<Record<string, unknown>>
  destinations: ConfigDestination[]
  notifications?: ConfigNotifications
}

enum SourceOrigin {
  Paths = "paths",
  Sqlite = "sqlite",
  Sources = "sources",
}

const FlatSourceType = {
  Path: "path",
  Sqlite: "sqlite",
} as const

interface SourceEntry {
  id: string
  origin: SourceOrigin
  index: number
  item: Record<string, unknown>
}

enum SourceWriteError {
  Duplicate = "duplicate",
  NotFound = "not-found",
}

interface SourceWriteSuccess {
  ok: true
  source: Source
}

interface SourceWriteFailure {
  ok: false
  error: SourceWriteError
}

type SourceWriteResult = SourceWriteSuccess | SourceWriteFailure

export {
  FlatSourceType,
  RetentionMode,
  SourceOrigin,
  SourceWriteError,
  type CachedConfig,
  type ConfigDestination,
  type ConfigDiscord,
  type ConfigNotifications,
  type ConfigFile,
  type SourceEntry,
  type SourceWriteResult,
  type RestoreJobOptions,
}