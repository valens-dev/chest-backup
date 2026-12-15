import type {
  DestinationType,
  RestoreDiffStatus,
  RestoreFileStatus,
  RestoreMode,
  RestorePhase,
  RestoreStatus,
} from "./enums"
import type { RestoreDatabasePlan, RestoreDatabaseTarget } from "./restore-database"

interface RestoreSnapshot {
  key: string
  fileCount: number | null
  totalSize: number | null
  createdAt?: string
}

interface RestoreSnapshotFile {
  path: string
  size: number
}

interface RestoreFileResult {
  path: string
  target: string
  size: number
  status: RestoreFileStatus
  error?: string
}

interface RestoreOptions {
  files?: string[]
  targetRoot?: string
  overwrite?: boolean
  dryRun?: boolean
}

interface RestoreRequest extends RestoreOptions {
  destinationId: string
  periodKey: string
  mode?: RestoreMode
  sourceId?: string
  database?: string
  safetyBackup?: boolean
}

interface RestoreStats {
  totalFiles: number
  restoredCount: number
  skippedCount: number
  failedCount: number
  restoredBytes: number
}

interface RestoreResult extends RestoreStats {
  success: boolean
  files: RestoreFileResult[]
  totalBytes: number
  durationMs: number
  errors: string[]
}

interface RestoreProgressEvent extends RestoreStats {
  phase: RestorePhase
  completedFiles: number
  currentPath?: string
  currentFileBytes: number
  currentFileTotal: number
  speed: number
}

interface RestoreJob extends RestoreProgressEvent, Omit<RestoreRequest, "files"> {
  id: string
  status: RestoreStatus
  mode: RestoreMode
  destinationName?: string
  destinationPath: string
  destinationType: DestinationType
  sourceLabel?: string
  targetRoot: string
  overwrite: boolean
  dryRun: boolean
  safetyBackup: boolean
  safetyPath?: string
  startedAt: string
  finishedAt?: string
  totalBytes: number
  files: RestoreFileResult[]
  errors: string[]
  durationMs?: number
}

interface RestoreDiffFile {
  path: string
  target: string
  size: number
  currentSize: number | null
  status: RestoreDiffStatus
}

interface RestoreDiffSummary {
  total: number
  newCount: number
  changedCount: number
  sameCount: number
  conflictCount: number
  totalBytes: number
  changedBytes: number
}

interface RestoreVolumeTarget {
  sourceId: string
  label: string
  containerName: string
  volumePath: string
  fileCount: number
  totalBytes: number
}

interface RestoreTargets {
  databases: RestoreDatabaseTarget[]
  volumes: RestoreVolumeTarget[]
}

interface RestoreVolumePlan {
  target: RestoreVolumeTarget
  containerRunning: boolean
}

interface RestorePlanRequest extends RestoreRequest {
  mode: RestoreMode
}

interface RestorePlan {
  mode: RestoreMode
  files: RestoreDiffFile[]
  summary: RestoreDiffSummary
  database?: RestoreDatabasePlan
  volume?: RestoreVolumePlan
}

export type {
  RestoreSnapshot,
  RestoreSnapshotFile,
  RestoreFileResult,
  RestoreOptions,
  RestoreRequest,
  RestoreResult,
  RestoreProgressEvent,
  RestoreJob,
  RestoreDiffFile,
  RestoreDiffSummary,
  RestoreVolumeTarget,
  RestoreTargets,
  RestoreVolumePlan,
  RestorePlanRequest,
  RestorePlan,
}
