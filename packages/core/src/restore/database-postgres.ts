import { $ } from "bun"
import type { PostgresContainerSource, PostgresSource } from "../types/config"
import type {
  DatabaseContentStats,
  DatabaseInspection,
  PostgresTableRow,
  ShellResult,
  TableCountRow,
} from "../types/database"
import { countMapFrom, parseJsonRows, quoteIdent, quoteLiteral, safeInspect } from "./database-query"
import { buildPostgresStats, inspectPostgresDump, tableDisplayName } from "./database-postgres-dump"

const PG_COLUMNS_SQL = `SELECT coalesce(json_agg(row_to_json(t) ORDER BY t.schema, t.name), '[]'::json) FROM (
  SELECT n.nspname AS schema, c.relname AS name, array_agg(a.attname ORDER BY a.attnum) AS columns
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN pg_attribute a ON a.attrelid = c.oid
  WHERE c.relkind IN ('r', 'p') AND NOT c.relispartition
    AND a.attnum > 0 AND NOT a.attisdropped
    AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
    AND has_table_privilege(c.oid, 'SELECT')
  GROUP BY n.nspname, c.relname
) t`

const pgCountSelect = (row: PostgresTableRow): string => {
  const qualified = `${quoteIdent(row.schema)}.${quoteIdent(row.name)}`
  return `SELECT ${quoteLiteral(tableDisplayName(row))}::text AS name, count(*)::bigint AS rows FROM ${qualified}`
}

const pgCountsSql = (rows: PostgresTableRow[]): string =>
  `SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (${rows.map(pgCountSelect).join(" UNION ALL ")}) t`

const runPsql = (source: PostgresSource | PostgresContainerSource, database: string, sql: string): Promise<ShellResult> =>
  source.type === "postgres"
    ? $`PGPASSWORD=${source.password} psql -h ${source.host} -p ${String(source.port)} -U ${source.user} -d ${database} -t -A -c ${sql}`
        .quiet()
        .nothrow()
    : $`docker exec ${source.containerName} psql -U ${source.user} -d ${database} -t -A -c ${sql}`.quiet().nothrow()

const queryPsqlRows = async <T>(source: PostgresSource | PostgresContainerSource, database: string, sql: string, label: string): Promise<T[]> => {
  const result = await runPsql(source, database, sql)
  return parseJsonRows<T>(result, label)
}

const inspectPostgresTarget = async (
  source: PostgresSource | PostgresContainerSource,
  database: string,
  label: string,
): Promise<DatabaseContentStats> => {
  const tables = await queryPsqlRows<PostgresTableRow>(source, database, PG_COLUMNS_SQL, `${label} schema`)
  if (!tables.length) return { tables: [], totalRows: 0 }
  const countRows = await queryPsqlRows<TableCountRow>(source, database, pgCountsSql(tables), `${label} row counts`)
  return buildPostgresStats(tables, countMapFrom(countRows))
}

const inspectPostgresSnapshot = (source: PostgresSource | PostgresContainerSource, dumpPath: string): Promise<DatabaseInspection> =>
  safeInspect(inspectPostgresDump(dumpPath), { source: source.database }, "failed to inspect postgres snapshot dump")

const inspectPostgresCurrent = (source: PostgresSource | PostgresContainerSource, database: string): Promise<DatabaseInspection> => {
  const query = inspectPostgresTarget(source, database, "current postgres database")
  return safeInspect(query, { database }, "failed to inspect current postgres database")
}

export { inspectPostgresSnapshot, inspectPostgresCurrent }
