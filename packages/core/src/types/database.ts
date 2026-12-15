import type { RestoreDatabaseTableDiff, RestoreDiffStatus } from "@chest-backup/shared"
import type { PostgresContainerSource, PostgresSource, SqliteContainerSource, SqliteSource } from "./config"

interface DatabaseProbe {
  exists: boolean
  size: number | null
  note?: string
}

type DatabaseSource = PostgresSource | PostgresContainerSource | SqliteSource | SqliteContainerSource

interface ShellResult {
  stdout: Buffer | string
  stderr: Buffer | string
  exitCode: number
}

interface DatabaseTableInfo {
  name: string
  rows: number
  signature: string
}

interface DatabaseContentStats {
  tables: DatabaseTableInfo[]
  totalRows: number
}

interface DatabaseInspection {
  stats: DatabaseContentStats | null
  note?: string
}

interface DatabaseComparison {
  status: RestoreDiffStatus
  tables: RestoreDatabaseTableDiff[]
}

interface PostgresTableRow {
  schema: string
  name: string
  columns: string[]
}

interface TableCountRow {
  name: string
  rows: number
}

interface SqliteSchemaRow {
  name: string
  sql: string
}

interface SqliteQueryTarget {
  dbPath: string
  containerName?: string
}

interface CopyParserState {
  tables: PostgresTableRow[]
  counts: Map<string, number>
  current: PostgresTableRow | null
  rows: number
  partial: string
}

export type {
  DatabaseProbe,
  DatabaseSource,
  ShellResult,
  DatabaseTableInfo,
  DatabaseContentStats,
  DatabaseInspection,
  DatabaseComparison,
  PostgresTableRow,
  TableCountRow,
  SqliteSchemaRow,
  SqliteQueryTarget,
  CopyParserState,
}
