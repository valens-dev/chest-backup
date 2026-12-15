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

interface RestoreFormFields {
  mode: RestoreMode
  database: string
  targetRoot: string
  selected: Set<string>
  currentDbTarget?: RestoreDatabaseTarget
}

interface RestoreSourceState {
  destinations?: Destination[]
  dbTargets: RestoreDatabaseTarget[]
  volumeTargets: RestoreVolumeTarget[]
  targets?: RestoreTargets
}

interface RestorePageModelInput extends RestoreFormFields {
  files?: RestoreSnapshotFile[]
  plan?: RestorePlan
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

interface RestoreEffectsInput extends RestoreSourceState {
  currentDbTarget?: RestoreDatabaseTarget
  mode: RestoreMode
  sourceId: string | null
  setDestId: (destId: string | null) => void
  setPeriodKey: (periodKey: string | null) => void
  setSourceId: (sourceId: string | null) => void
  setDatabase: (database: string) => void
  setMode: (mode: RestoreMode) => void
}

interface RestoreSubmitInput extends RestoreFormFields {
  destId: string | null
  periodKey: string | null
  sourceId: string | null
  overwrite: boolean
  dryRun: boolean
  safetyBackup: boolean
}

interface RestoreRequestInput extends Omit<RestoreSubmitInput, "destId" | "periodKey"> {
  destId: string
  periodKey: string
}

interface RestorePageContextValue extends RestorePageModel, RestoreSubmitInput, RestoreSourceState {
  destLoading: boolean
  snapshots?: RestoreSnapshot[]
  snapLoading: boolean
  snapshotCount?: RestoreSnapshotCount
  files?: RestoreSnapshotFile[]
  filesLoading: boolean
  targetsLoading: boolean
  plan?: RestorePlan
  planLoading: boolean
  planError: Error | null
  activeJob?: RestoreJob | null
  currentVolumeTarget?: RestoreVolumeTarget
  dest?: Destination
  snapshot?: RestoreSnapshot
  search: string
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
