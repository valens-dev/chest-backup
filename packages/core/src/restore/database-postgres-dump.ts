import type {
  CopyParserState,
  DatabaseContentStats,
  DatabaseTableInfo,
  PostgresTableRow,
} from "../types/database"
import { isCustomDump } from "./database"
import { pgBinPath } from "./database-probe"

const PG_IDENT = `(?:"(?:[^"]|"")*"|[A-Za-z_][A-Za-z0-9_$]*)`
const COPY_LINE_PATTERN = new RegExp(`^COPY (?:(?:(${PG_IDENT})\\.)?(${PG_IDENT}))(?:\\s*\\((.*)\\))? FROM stdin;$`)
const COLUMN_IDENT_PATTERN = new RegExp(PG_IDENT, "g")
const COPY_END = "\\."

const unquoteIdentifier = (value: string): string => {
  if (!value.startsWith('"')) return value
  return value.slice(1, -1).replace(/""/g, '"')
}

const tableDisplayName = (row: PostgresTableRow): string => `${row.schema}.${row.name}`

const parseColumns = (raw: string): string[] => [...raw.matchAll(COLUMN_IDENT_PATTERN)].map((match) => unquoteIdentifier(match[0]))

const parseCopyLine = (line: string): PostgresTableRow | null => {
  const match = COPY_LINE_PATTERN.exec(line)
  if (!match) return null
  const schema = unquoteIdentifier(match.at(1) ?? "public")
  const name = unquoteIdentifier(match.at(2) ?? "")
  const columnList = match.at(3)
  const columns = columnList === undefined ? [] : parseColumns(columnList)
  return { schema, name, columns }
}

const emptyParserState = (): CopyParserState => ({
  tables: [],
  counts: new Map<string, number>(),
  current: null,
  rows: 0,
  partial: "",
})

const finishCopyBlock = (state: CopyParserState): void => {
  if (!state.current) return
  state.counts.set(tableDisplayName(state.current), state.rows)
  state.current = null
  state.rows = 0
}

const handleDumpLine = (state: CopyParserState, line: string): CopyParserState => {
  if (state.current) {
    if (line === COPY_END) finishCopyBlock(state)
    else state.rows += 1
    return state
  }
  const table = parseCopyLine(line)
  if (!table) return state
  state.tables.push(table)
  state.current = table
  state.rows = 0
  return state
}

const consumeDumpText = (state: CopyParserState, text: string): void => {
  const lines = (state.partial + text).split("\n")
  state.partial = lines.pop() ?? ""
  lines.forEach((line) => handleDumpLine(state, line))
}

const tableInfoFor = (row: PostgresTableRow, counts: Map<string, number>): DatabaseTableInfo => {
  const display = tableDisplayName(row)
  return { name: display, rows: counts.get(display) ?? 0, signature: row.columns.join("\u001f") }
}

const buildPostgresStats = (tables: PostgresTableRow[], counts: Map<string, number>): DatabaseContentStats => {
  const infos = tables.map((row) => tableInfoFor(row, counts))
  return { tables: infos, totalRows: infos.reduce((acc, table) => acc + table.rows, 0) }
}

const finalizeParserStats = (state: CopyParserState): DatabaseContentStats => {
  if (state.partial.length > 0) handleDumpLine(state, state.partial)
  return buildPostgresStats(state.tables, state.counts)
}

const collectDumpStats = async (stream: ReadableStream<Uint8Array>): Promise<DatabaseContentStats> => {
  const state = emptyParserState()
  const decoder = new TextDecoder()
  const reader = stream.getReader()
  let result = await reader.read()

  while (!result.done) {
    consumeDumpText(state, decoder.decode(result.value, { stream: true }))
    result = await reader.read()
  }
  consumeDumpText(state, `${decoder.decode()}\n`)
  return finalizeParserStats(state)
}

const firstErrorLine = (value: string): string => value.trim().split("\n")[0] ?? "pg_restore failed"

const readCustomDumpStats = async (dumpPath: string): Promise<DatabaseContentStats> => {
  const proc = Bun.spawn([pgBinPath("pg_restore"), "--data-only", "--file=-", dumpPath], { stdout: "pipe", stderr: "pipe" })
  const stats = await collectDumpStats(proc.stdout)
  const stderrText = await new Response(proc.stderr).text()
  const exitCode = await proc.exited
  if (exitCode !== 0) throw new Error(`pg_restore failed: ${firstErrorLine(stderrText)}`)
  return stats
}

const readPlainDumpStats = async (dumpPath: string): Promise<DatabaseContentStats> =>
  collectDumpStats(Bun.file(dumpPath).stream())

const inspectPostgresDump = async (dumpPath: string): Promise<DatabaseContentStats> => {
  if (isCustomDump(dumpPath)) return readCustomDumpStats(dumpPath)
  return readPlainDumpStats(dumpPath)
}

export { tableDisplayName, buildPostgresStats, inspectPostgresDump }
