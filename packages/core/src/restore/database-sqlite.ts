import { $ } from "bun"
import { Database } from "bun:sqlite"
import type { SqliteContainerSource, SqliteSource } from "../types/config"
import type {
  DatabaseContentStats,
  DatabaseInspection,
  DatabaseTableInfo,
  ShellResult,
  SqliteQueryTarget,
  SqliteSchemaRow,
  TableCountRow,
} from "../types/database"
import { countMapFrom, parseJsonRows, quoteIdent, quoteLiteral, safeInspect } from "./database-query"

const SQLITE_SCHEMA_SQL = "SELECT name, coalesce(sql, '') AS sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"

const normalizeSchema = (sql: string): string => sql.replace(/\s+/g, " ").trim()

const sqliteCountsSql = (tables: SqliteSchemaRow[]): string =>
  tables
    .map((table) => `SELECT ${quoteLiteral(table.name)} AS name, COUNT(*) AS rows FROM ${quoteIdent(table.name)}`)
    .join(" UNION ALL ")

const runSqliteQuery = (target: SqliteQueryTarget, sql: string): Promise<ShellResult> =>
  $`docker exec ${target.containerName} sqlite3 -json ${target.dbPath} ${sql}`.quiet().nothrow()

const queryBunSqlite = <T>(dbPath: string, sql: string): T[] => {
  const db = new Database(dbPath, { readonly: true })
  try {
    return db.query(sql).all() as T[]
  } finally {
    db.close()
  }
}

const querySqliteRows = async <T>(target: SqliteQueryTarget, sql: string, label: string): Promise<T[]> => {
  if (target.containerName) {
    const result = await runSqliteQuery(target, sql)
    return parseJsonRows<T>(result, label)
  }
  return queryBunSqlite<T>(target.dbPath, sql)
}

const tableInfoFor = (table: SqliteSchemaRow, counts: Map<string, number>): DatabaseTableInfo => ({
  name: table.name,
  rows: counts.get(table.name) ?? 0,
  signature: normalizeSchema(table.sql),
})

const buildSqliteStats = (schemaRows: SqliteSchemaRow[], countRows: TableCountRow[]): DatabaseContentStats => {
  const counts = countMapFrom(countRows)
  const tables = schemaRows.map((row) => tableInfoFor(row, counts))
  return { tables, totalRows: tables.reduce((acc, table) => acc + table.rows, 0) }
}

const inspectSqliteTarget = async (target: SqliteQueryTarget, label: string): Promise<DatabaseContentStats> => {
  const schemaRows = await querySqliteRows<SqliteSchemaRow>(target, SQLITE_SCHEMA_SQL, `${label} schema`)
  if (!schemaRows.length) return { tables: [], totalRows: 0 }
  const countRows = await querySqliteRows<TableCountRow>(target, sqliteCountsSql(schemaRows), `${label} row counts`)
  return buildSqliteStats(schemaRows, countRows)
}

const sqliteTargetFor = (source: SqliteSource | SqliteContainerSource): SqliteQueryTarget =>
  source.type === "sqlite-container" ? { dbPath: source.dbPath, containerName: source.containerName } : { dbPath: source.path }

const inspectSqlite = (
  target: SqliteQueryTarget,
  label: string,
  context: Record<string, unknown>,
  message: string,
): Promise<DatabaseInspection> => safeInspect(inspectSqliteTarget(target, label), context, message)

const inspectSqliteSnapshot = (dumpPath: string): Promise<DatabaseInspection> =>
  inspectSqlite({ dbPath: dumpPath }, "sqlite snapshot dump", { dumpPath }, "failed to inspect sqlite snapshot dump")

const inspectSqliteCurrent = (source: SqliteSource | SqliteContainerSource): Promise<DatabaseInspection> =>
  inspectSqlite(
    sqliteTargetFor(source),
    "current sqlite database",
    { source: source.type },
    "failed to inspect current sqlite database",
  )

export { inspectSqliteSnapshot, inspectSqliteCurrent }
