import { closeSync, copyFileSync, mkdirSync, openSync, readSync, renameSync } from "node:fs"
import { randomUUID } from "node:crypto"
import { dirname, join } from "node:path"
import { $ } from "bun"
import type { PostgresContainerSource, PostgresSource, SqliteContainerSource, SqliteSource } from "../types/config"
import type { DatabaseSource } from "../types/database"
import { logger } from "../utils/logger"
import { dumpDockerDatabase, dumpHostDatabase } from "../database/postgres"
import { dumpSqliteContainerDatabase, dumpSqliteDatabase } from "../database/sqlite"
import { startContainers, stopContainers } from "../docker/manager"
import { assertDbName, ensureContainerDatabase, ensureHostDatabase, pgBinPath, probeDatabase, stderrOf } from "./database-probe"

const CUSTOM_DUMP_MAGIC = "PGDMP"

const pgConnString = (source: PostgresSource, database: string): string =>
  `postgresql://${source.user}:${source.password}@${source.host}:${String(source.port)}/${database}`

const isCustomDump = (path: string): boolean => {
  const fd = openSync(path, "r")
  const buffer = Buffer.alloc(CUSTOM_DUMP_MAGIC.length)
  try {
    readSync(fd, buffer, 0, buffer.length, 0)
    return buffer.toString("utf8") === CUSTOM_DUMP_MAGIC
  } finally {
    closeSync(fd)
  }
}

const restorePostgresHost = async (source: PostgresSource, dumpPath: string, database: string, custom: boolean): Promise<void> => {
  await ensureHostDatabase(source, database)
  const result = custom
    ? await $`PGPASSWORD=${source.password} ${pgBinPath("pg_restore")} --clean --if-exists --no-owner --no-privileges --single-transaction -h ${source.host} -p ${String(source.port)} -U ${source.user} -d ${database} ${dumpPath}`
        .quiet()
        .nothrow()
    : await $`PGPASSWORD=${source.password} psql -h ${source.host} -p ${String(source.port)} -U ${source.user} -d ${database} -v ON_ERROR_STOP=1 -f ${dumpPath}`
        .quiet()
        .nothrow()
  if (result.exitCode === 0) return
  throw new Error(`Postgres restore failed: ${stderrOf(result)}`)
}

const restorePostgresContainer = async (source: PostgresContainerSource, dumpPath: string, database: string, custom: boolean): Promise<void> => {
  const remote = `/tmp/chest-restore-${randomUUID()}.dump`
  await $`docker cp ${dumpPath} ${source.containerName}:${remote}`.quiet()
  try {
    await ensureContainerDatabase(source, database)
    const result = custom
      ? await $`docker exec ${source.containerName} pg_restore --clean --if-exists --no-owner --no-privileges --single-transaction -U ${source.user} -d ${database} ${remote}`
          .quiet()
          .nothrow()
      : await $`docker exec ${source.containerName} psql -U ${source.user} -d ${database} -v ON_ERROR_STOP=1 -f ${remote}`.quiet().nothrow()
    if (result.exitCode === 0) return
    throw new Error(`Postgres restore failed: ${stderrOf(result)}`)
  } finally {
    await $`docker exec ${source.containerName} rm -f ${remote}`.nothrow().quiet()
  }
}

const restoreSqliteHost = (source: SqliteSource, dumpPath: string): void => {
  mkdirSync(dirname(source.path), { recursive: true })
  const temporary = `${source.path}.restore-${randomUUID()}`
  copyFileSync(dumpPath, temporary)
  renameSync(temporary, source.path)
  logger.info({ database: source.path }, "sqlite database restored")
}

const restoreSqliteContainer = async (source: SqliteContainerSource, dumpPath: string): Promise<void> => {
  await stopContainers([source.containerName])
  try {
    await $`docker cp ${dumpPath} ${source.containerName}:${source.dbPath}`.quiet()
    logger.info({ container: source.containerName, database: source.dbPath }, "sqlite database restored")
  } finally {
    await startContainers([source.containerName])
  }
}

const restorePostgresDatabase = async (
  source: PostgresSource | PostgresContainerSource,
  dumpPath: string,
  targetDatabase?: string,
): Promise<void> => {
  const database = targetDatabase?.trim() || source.database
  assertDbName(database)
  const custom = isCustomDump(dumpPath)
  if (source.type === "postgres") await restorePostgresHost(source, dumpPath, database, custom)
  else await restorePostgresContainer(source, dumpPath, database, custom)
}

const restoreDatabase = async (source: DatabaseSource, dumpPath: string, targetDatabase?: string): Promise<void> => {
  if (source.type === "postgres" || source.type === "postgres-container") {
    await restorePostgresDatabase(source, dumpPath, targetDatabase)
    return
  }

  if (source.type === "sqlite") restoreSqliteHost(source, dumpPath)
  else await restoreSqliteContainer(source, dumpPath)
}

const safeDumpSqlite = async (source: SqliteSource, outputPath: string): Promise<void> => {
  try {
    await dumpSqliteDatabase(source.path, outputPath)
  } catch (err) {
    logger.warn({ database: source.path, err }, "sqlite .backup failed, falling back to file copy")
    copyFileSync(source.path, outputPath)
  }
}

const backupCurrentDatabase = async (source: DatabaseSource, safetyDir: string, targetDatabase?: string): Promise<string | null> => {
  const isPostgres = source.type === "postgres" || source.type === "postgres-container"
  const database = targetDatabase?.trim() || (isPostgres ? source.database : undefined)
  const probe = await probeDatabase(source, database)
  if (!probe.exists) return null

  mkdirSync(safetyDir, { recursive: true })
  const outputPath = join(safetyDir, isPostgres ? "database.dump" : "database.db")
  if (source.type === "postgres") await dumpHostDatabase(pgConnString(source, database ?? source.database), database ?? source.database, outputPath)
  else if (source.type === "postgres-container") await dumpDockerDatabase(source.containerName, database ?? source.database, source.user, source.password, outputPath)
  else if (source.type === "sqlite") await safeDumpSqlite(source, outputPath)
  else await dumpSqliteContainerDatabase(source.containerName, source.dbPath, outputPath)

  return outputPath
}

export { backupCurrentDatabase, restoreDatabase, isCustomDump }
