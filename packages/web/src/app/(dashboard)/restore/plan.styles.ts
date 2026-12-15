const diffStrip = "flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs"
const diffStripLabel = "mr-1 text-xs font-medium text-muted-foreground"
const diffChip = "inline-flex items-center rounded-full px-2 py-0.5 font-semibold tabular-nums"
const diffChipNew = "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
const diffChipChanged = "bg-amber-500/15 text-amber-600 dark:text-amber-400"
const diffChipSame = "bg-muted text-muted-foreground"
const diffChipConflict = "bg-destructive/15 text-destructive"
const diffBytes = "ml-auto font-mono tabular-nums text-muted-foreground"
const databasePanel = "space-y-4"
const compareGrid = "flex items-center gap-3"
const compareBox = "min-w-0 flex-1 rounded-lg border p-3"
const compareLabel = "text-xs font-medium text-muted-foreground"
const compareValue = "mt-1 text-lg font-semibold tabular-nums"
const compareArrow = "h-4 w-4 shrink-0 text-muted-foreground"
const monoHint = "mt-1 truncate font-mono text-[11px] text-muted-foreground"
const monoValue = "break-all font-mono text-xs"
const compareMeta = "mt-1 text-xs tabular-nums text-muted-foreground"
const compareSkeletonLabel = "h-3 w-full"
const compareSkeletonValue = "mt-2 h-7 w-full"
const compareSkeletonMeta = "mt-2 h-3 w-full"
const compareSkeletonHint = "mt-2 h-3 w-full"
const compareSkeletonArrow = "h-4 w-4 shrink-0"
const planSkeletonStatus = "h-4 w-32"
const planSkeletonTable = "h-40 w-full"
const planSkeletonField = "space-y-2"
const planSkeletonFieldLabel = "h-4 w-24"
const planSkeletonInput = "h-9 w-full"
const planSkeletonHint = "h-3 w-full"
const databaseStatus = "flex items-center gap-2"
const tableSection = "space-y-2"
const tableList = "max-h-64 space-y-1 overflow-y-auto rounded-lg border p-2"
const tableRow = "flex flex-wrap items-center gap-2 rounded-md px-2 py-1 text-xs"
const tableName = "min-w-0 flex-1 truncate font-mono"
const schemaBadge = "rounded bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400"
const tableRows = "font-mono tabular-nums text-muted-foreground"
const monoInput = "font-mono"
const warningNote = "rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400"
const errorHint = "text-xs text-destructive"
const volumePanel = "space-y-1.5 rounded-lg border bg-muted/20 p-3"
const volumeRow = "flex flex-wrap items-center gap-2 text-xs"
const stateChip = "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
const stateRunning = "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
const stateStopped = "bg-muted text-muted-foreground"
const safetyIcon = "h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
const safetyLine = "flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
const safetyRow = "flex items-center gap-1.5"

export {
  diffStrip,
  diffStripLabel,
  diffChip,
  diffChipNew,
  diffChipChanged,
  diffChipSame,
  diffChipConflict,
  diffBytes,
  databasePanel,
  compareGrid,
  compareBox,
  compareLabel,
  compareValue,
  compareArrow,
  monoHint,
  monoValue,
  compareMeta,
  compareSkeletonLabel,
  compareSkeletonValue,
  compareSkeletonMeta,
  compareSkeletonHint,
  compareSkeletonArrow,
  planSkeletonStatus,
  planSkeletonTable,
  planSkeletonField,
  planSkeletonFieldLabel,
  planSkeletonInput,
  planSkeletonHint,
  databaseStatus,
  tableSection,
  tableList,
  tableRow,
  tableName,
  schemaBadge,
  tableRows,
  monoInput,
  warningNote,
  errorHint,
  volumePanel,
  volumeRow,
  stateChip,
  stateRunning,
  stateStopped,
  safetyIcon,
  safetyLine,
  safetyRow,
}
