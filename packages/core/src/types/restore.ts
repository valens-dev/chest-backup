import type {
  RestoreDiffStatus,
  RestoreFileResult,
  RestoreMode,
  RestoreProgressEvent,
  RestoreResult,
  RestoreSnapshotFile,
  Source,
} from "@chest-backup/shared"
import type { Destination } from "./config"

interface RestoreContext {
  targetRoot: string
  overwrite: boolean
  dryRun: boolean
}

interface FileOutcome {
  result: RestoreFileResult
  bytes: number
}

interface TargetResolution {
  target: string
  skipped: boolean
}

interface RestoreCounters {
  completed: number
  restored: number
  skipped: number
  failed: number
  bytes: number
}

interface ProgressTotals {
  totalFiles: number
  totalBytes: number
  missingErrors: string[]
}

type RestoreProgressCallback = (event: RestoreProgressEvent) => void

type FileProgressCallback = (transferred: number, total: number) => void

type FileProgressReporter = (transferred: number, total: number) => number

type FileRestoreHandler = (file: RestoreSnapshotFile, onFileProgress: FileProgressCallback) => Promise<FileOutcome>

interface RestoreProgressArgs {
  onProgress?: RestoreProgressCallback
}

interface RestoreFileArgs extends RestoreProgressArgs {
  dest: Destination
  periodKey: string
  files: RestoreSnapshotFile[]
}

interface RestoreExecutionArgs extends RestoreFileArgs {
  context: RestoreContext
  signal: AbortSignal
}

interface RestoreHandlerBase extends RestoreExecutionArgs {
  handler: FileRestoreHandler
}

interface FileProgressArgs extends RestoreProgressArgs {
  totals: ProgressTotals
  counts: RestoreCounters
  file: RestoreSnapshotFile
  startedAt: number
  transferred: number
  total: number
}

interface RestoreRunArgs extends RestoreExecutionArgs {
  missing: string[]
}

interface FileSelection {
  selected: RestoreSnapshotFile[]
  missing: string[]
}

interface RestoreHandlerArgs extends RestoreHandlerBase {
  missing: string[]
}

interface ProcessFilesArgs extends RestoreHandlerBase {
  totals: ProgressTotals
  counts: RestoreCounters
  results: RestoreFileResult[]
  startedAt: number
}

type RestoreDriverArgs = Omit<RestoreRunArgs, "missing" | "signal" | "onProgress"> & {
  restoreWithHandler: (handler: FileRestoreHandler) => Promise<RestoreResult>
}

interface TargetClassification {
  currentSize: number | null
  status: RestoreDiffStatus
}

interface DownloadedFile {
  target: string
  size: number
}

interface RestorePlanInput extends RestoreFileArgs {
  mode: RestoreMode
  sources: Source[]
  targetRoot: string
  sourceId?: string
  database?: string
}

interface PreparedSnapshotFile {
  path: string
  tempDir: string | null
}

interface VolumeRestoreArgs extends RestoreFileArgs {
  source: Source
  selected?: string[]
  overwrite: boolean
  dryRun: boolean
  safetyBackup: boolean
  safetyDir: string
  controller: AbortController
}

export type {
  RestoreContext,
  FileOutcome,
  TargetResolution,
  RestoreCounters,
  ProgressTotals,
  RestoreProgressCallback,
  FileProgressCallback,
  FileProgressReporter,
  FileRestoreHandler,
  FileProgressArgs,
  RestoreRunArgs,
  ProcessFilesArgs,
  FileSelection,
  RestoreHandlerArgs,
  RestoreDriverArgs,
  TargetClassification,
  DownloadedFile,
  RestorePlanInput,
  PreparedSnapshotFile,
  VolumeRestoreArgs,
}
