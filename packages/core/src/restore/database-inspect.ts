import type { RestoreDatabaseTarget } from "@chest-backup/shared"
import type { Destination } from "../types/config"
import type { DatabaseInspection, DatabaseSource } from "../types/database"
import type { PreparedSnapshotFile, RestorePlanInput } from "../types/restore"
import { logger } from "../utils/logger"
import { cleanupPreparedFile, prepareSnapshotFile } from "./download"
import { errorMessage } from "./database-query"
import { inspectPostgresCurrent, inspectPostgresSnapshot } from "./database-postgres"
import { inspectSqliteCurrent, inspectSqliteSnapshot } from "./database-sqlite"

const SNAPSHOT_CACHE_LIMIT = 32
const snapshotCache = new Map<string, DatabaseInspection>()

const snapshotCacheKey = (
  dest: Destination,
  periodKey: string,
  source: DatabaseSource,
  target: RestoreDatabaseTarget,
): string => [dest.id ?? dest.path, periodKey, source.type, target.sourceId, target.dumpPath, String(target.dumpSize)].join("|")

const readCachedSnapshot = (key: string): DatabaseInspection | undefined => snapshotCache.get(key)

const cacheSnapshot = (key: string, inspection: DatabaseInspection): void => {
  if (!inspection.stats) return
  if (snapshotCache.size >= SNAPSHOT_CACHE_LIMIT) {
    const oldest = snapshotCache.keys().next().value
    if (oldest) snapshotCache.delete(oldest)
  }
  snapshotCache.set(key, inspection)
}

const inspectSnapshotDump = async (source: DatabaseSource, dumpPath: string): Promise<DatabaseInspection> => {
  if (source.type === "postgres" || source.type === "postgres-container") return inspectPostgresSnapshot(source, dumpPath)
  return inspectSqliteSnapshot(dumpPath)
}

const inspectPreparedSnapshot = async (source: DatabaseSource, prepared: PreparedSnapshotFile): Promise<DatabaseInspection> => {
  try {
    return await inspectSnapshotDump(source, prepared.path)
  } catch (err) {
    logger.warn({ source: source.type, err }, "failed to inspect snapshot database dump")
    return { stats: null, note: errorMessage(err) }
  } finally {
    cleanupPreparedFile(prepared)
  }
}

const inspectSnapshot = async (
  input: RestorePlanInput,
  source: DatabaseSource,
  target: RestoreDatabaseTarget,
): Promise<DatabaseInspection> => {
  const key = snapshotCacheKey(input.dest, input.periodKey, source, target)
  const cached = readCachedSnapshot(key)
  if (cached) return cached

  let prepared: PreparedSnapshotFile
  try {
    prepared = await prepareSnapshotFile(input.dest, input.periodKey, target.dumpPath, new AbortController())
  } catch (err) {
    logger.warn({ dumpPath: target.dumpPath, err }, "failed to download snapshot database dump for comparison")
    return { stats: null, note: errorMessage(err) }
  }
  const inspection = await inspectPreparedSnapshot(source, prepared)
  cacheSnapshot(key, inspection)
  return inspection
}

const inspectCurrentDatabase = async (source: DatabaseSource, database?: string): Promise<DatabaseInspection> => {
  if (source.type === "postgres" || source.type === "postgres-container") {
    return inspectPostgresCurrent(source, database?.trim() || source.database)
  }
  return inspectSqliteCurrent(source)
}

export { inspectSnapshot, inspectCurrentDatabase }
