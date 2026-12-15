import type { RestoreDatabaseTableDiff, RestoreDiffFile, RestoreDiffSummary, RestoreMode } from "@chest-backup/shared"

type DiffByPath = Record<string, RestoreDiffFile>

interface DiffSummaryProps {
  summary: RestoreDiffSummary
  label: string
}

type RestoreModeLabels = Record<RestoreMode, string>

interface DatabaseTableRowProps {
  table: RestoreDatabaseTableDiff
}

interface DatabaseTableDiffListProps {
  tables: RestoreDatabaseTableDiff[]
}

export type { DiffByPath, DiffSummaryProps, RestoreModeLabels, DatabaseTableRowProps, DatabaseTableDiffListProps }
