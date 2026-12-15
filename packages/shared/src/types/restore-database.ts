import type { RestoreDatabaseTableStatus, RestoreDiffStatus } from "./enums"

type RestoreDatabaseType = "postgres" | "postgres-container" | "sqlite" | "sqlite-container"

interface RestoreDatabaseTarget {
  sourceId: string
  type: RestoreDatabaseType
  label: string
  dumpPath: string
  dumpSize: number
  database?: string
  path?: string
}

interface RestoreDatabaseTableDiff {
  name: string
  snapshotRows: number | null
  currentRows: number | null
  schemaChanged: boolean
  status: RestoreDatabaseTableStatus
}

interface RestoreDatabasePlan {
  target: RestoreDatabaseTarget
  database?: string
  status?: RestoreDiffStatus
  currentExists: boolean
  currentSize: number | null
  snapshotTableCount: number | null
  snapshotRowCount: number | null
  currentTableCount: number | null
  currentRowCount: number | null
  tables: RestoreDatabaseTableDiff[]
  currentNote?: string
  snapshotNote?: string
}

export type { RestoreDatabaseType, RestoreDatabaseTarget, RestoreDatabaseTableDiff, RestoreDatabasePlan }
