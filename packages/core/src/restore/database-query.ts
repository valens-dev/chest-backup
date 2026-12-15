import type { DatabaseContentStats, DatabaseInspection, ShellResult, TableCountRow } from "../types/database"
import { logger } from "../utils/logger"
import { stderrOf } from "./database-probe"

const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err))

const quoteIdent = (value: string): string => `"${value.replace(/"/g, '""')}"`

const quoteLiteral = (value: string): string => `'${value.replace(/'/g, "''")}'`

const parseJsonRows = <T>(result: ShellResult, label: string): T[] => {
  if (result.exitCode !== 0) throw new Error(`${label} failed: ${stderrOf(result)}`)
  const raw = result.stdout.toString().trim()
  if (!raw) return []
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed)) throw new Error(`${label} returned unexpected output`)
  return parsed as T[]
}

const countMapFrom = (rows: TableCountRow[]): Map<string, number> => {
  const counts = new Map<string, number>()
  rows.forEach((row) => counts.set(row.name, row.rows))
  return counts
}

const safeInspect = async (query: Promise<DatabaseContentStats>, context: Record<string, unknown>, message: string): Promise<DatabaseInspection> => {
  try {
    return { stats: await query }
  } catch (err) {
    logger.warn({ ...context, err }, message)
    return { stats: null, note: errorMessage(err) }
  }
}

export { errorMessage, parseJsonRows, quoteIdent, quoteLiteral, countMapFrom, safeInspect }
