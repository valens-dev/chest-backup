import type {
  Destination,
  RestoreDatabaseTarget,
  RestoreDiffSummary,
  RestoreJob,
  RestoreMode,
  RestorePlan,
  RestoreSnapshot,
  RestoreSnapshotFile,
  RestoreTargets,
  RestoreVolumeTarget,
} from "@chest-backup/shared"
import type { DiffByPath } from "./restore"
import type { FileTreeContextValue } from "./file-tree"

interface RestoreSnapshotCount {
  fileCount: number
  totalSize: number
}

type RestoreModeMap = Partial<Record<string, RestoreMode>>

interface RestorePageModelInput {
  mode: RestoreMode
  files?: RestoreSnapshotFile[]
  plan?: RestorePlan
  selected: Set<string>
  targetRoot: string
  database: string
  currentDbTarget?: RestoreDatabaseTarget
  currentVolumeTarget?: RestoreVolumeTarget
  activeJob?: RestoreJob | null
  startPending: boolean
  hasScope: boolean
}

interface RestorePageModel {
  treeFiles: RestoreSnapshotFile[]
  diffByPath: DiffByPath
  displaySummary?: RestoreDiffSummary
  selectedCount: number
  isBusy: boolean
  canRestore: boolean
  target: string
  confirmTarget: string
}

interface RestoreEffectsInput {
  destinations?: Destination[]
  dbTargets: RestoreDatabaseTarget[]
  volumeTargets: RestoreVolumeTarget[]
  currentDbTarget?: RestoreDatabaseTarget
  mode: RestoreMode
  sourceId: string | null
  targets?: RestoreTargets
  setDestId: (destId: string | null) => void
  setPeriodKey: (periodKey: string | null) => void
  setSourceId: (sourceId: string | null) => void
  setDatabase: (database: string) => void
  setMode: (mode: RestoreMode) => void
}

interface RestoreSubmitInput {
  destId: string | null
  periodKey: string | null
  mode: RestoreMode
  sourceId: string | null
  database: string
  targetRoot: string
  selected: Set<string>
  currentDbTarget?: RestoreDatabaseTarget
  overwrite: boolean
  dryRun: boolean
  safetyBackup: boolean
}

interface RestoreRequestInput extends Omit<RestoreSubmitInput, "destId" | "periodKey"> {
  destId: string
  periodKey: string
}

interface RestorePageContextValue extends RestorePageModel {
  destinations?: Destination[]
  destLoading: boolean
  snapshots?: RestoreSnapshot[]
  snapLoading: boolean
  snapshotCount?: RestoreSnapshotCount
  files?: RestoreSnapshotFile[]
  filesLoading: boolean
  targets?: RestoreTargets
  targetsLoading: boolean
  plan?: RestorePlan
  planLoading: boolean
  planError: Error | null
  activeJob?: RestoreJob | null
  dbTargets: RestoreDatabaseTarget[]
  volumeTargets: RestoreVolumeTarget[]
  currentDbTarget?: RestoreDatabaseTarget
  currentVolumeTarget?: RestoreVolumeTarget
  dest?: Destination
  snapshot?: RestoreSnapshot
  mode: RestoreMode
  destId: string | null
  periodKey: string | null
  sourceId: string | null
  database: string
  targetRoot: string
  overwrite: boolean
  dryRun: boolean
  safetyBackup: boolean
  search: string
  selected: Set<string>
  expandedDirs: Set<string>
  startPending: boolean
  cancelPending: boolean
  confirmOpen: boolean
  cancelOpen: boolean
  fileTreeValue: FileTreeContextValue
  onDestChange: (value: string) => void
  onPeriodChange: (value: string | null) => void
  onModeChange: (value: string) => void
  onSourceChange: (value: string) => void
  onDatabaseChange: (value: string) => void
  onTargetRootChange: (value: string) => void
  onOverwriteChange: (value: boolean) => void
  onDryRunChange: (value: boolean) => void
  onSafetyBackupChange: (value: boolean) => void
  onSearchChange: (value: string) => void
  onTogglePath: (path: string) => void
  onToggleMany: (paths: string[], select: boolean) => void
  onToggleExpand: (path: string) => void
  onOpenConfirm: () => void
  onCloseConfirm: () => void
  onConfirmRestore: () => void
  onOpenCancel: () => void
  onCloseCancel: () => void
  onConfirmCancel: () => void
}

export type {
  RestoreSnapshotCount,
  RestoreModeMap,
  RestorePageModelInput,
  RestorePageModel,
  RestoreEffectsInput,
  RestoreSubmitInput,
  RestoreRequestInput,
  RestorePageContextValue,
}
