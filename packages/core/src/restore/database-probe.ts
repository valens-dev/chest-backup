import { existsSync, statSync } from "node:fs"
import { $ } from "bun"
import { isDatabaseName } from "@chest-backup/shared"
import type { PostgresContainerSource, PostgresSource, SqliteContainerSource, SqliteSource } from "../types/config"
import type { DatabaseProbe, DatabaseSource, ShellResult } from "../types/database"
import { logger } from "../utils/logger"

const PG_VERSIONS = [19, 18, 17, 16]

const assertDbName = (database: string): void => {
  if (!isDatabaseName(database)) throw new Error(`Invalid database name: ${database}`)
}

const pgBinPath = (name: string): string => {
  const candidates = PG_VERSIONS.map((version) => `/usr/lib/postgresql/${String(version)}/bin/${name}`)
  return candidates.find(existsSync) ?? name
}

const escapeLiteral = (value: string): string => value.replace(/'/g, "''")

const firstLine = (value: string): string => value.trim().split("\n")[0] ?? value.trim()

const stderrOf = (result: ShellResult): string => firstLine(result.stderr.toString())

const parsePostgresProbe = (result: ShellResult): DatabaseProbe => {
  if (result.exitCode !== 0) return { exists: false, size: null, note: stderrOf(result) }
  const value = result.stdout.toString().trim()
  return value ? { exists: true, size: Number(value) } : { exists: false, size: null }
}

const probePostgresHost = async (source: PostgresSource, database: string): Promise<DatabaseProbe> => {
  const sql = `SELECT pg_database_size(datname) FROM pg_database WHERE datname = '${escapeLiteral(database)}'`
  const result = await $`PGPASSWORD=${source.password} psql -h ${source.host} -p ${String(source.port)} -U ${source.user} -d postgres -t -A -c ${sql}`
    .quiet()
    .nothrow()
  return parsePostgresProbe(result)
}

const probePostgresContainer = async (source: PostgresContainerSource, database: string): Promise<DatabaseProbe> => {
  const sql = `SELECT pg_database_size(datname) FROM pg_database WHERE datname = '${escapeLiteral(database)}'`
  const result = await $`docker exec ${source.containerName} psql -U ${source.user} -d postgres -t -A -c ${sql}`.quiet().nothrow()
  return parsePostgresProbe(result)
}

const probeSqliteHost = (source: SqliteSource): DatabaseProbe => {
  const entry = statSync(source.path, { throwIfNoEntry: false })
  return entry?.isFile() ? { exists: true, size: entry.size } : { exists: false, size: null }
}

const probeSqliteContainer = async (source: SqliteContainerSource): Promise<DatabaseProbe> => {
  const result = await $`docker exec ${source.containerName} wc -c ${source.dbPath}`.quiet().nothrow()
  if (result.exitCode !== 0) return { exists: false, size: null, note: stderrOf(result) }
  const size = Number(result.stdout.toString().trim().split(/\s+/)[0])
  return { exists: true, size: Number.isFinite(size) ? size : null }
}

const probeDatabase = async (source: DatabaseSource, targetDatabase?: string): Promise<DatabaseProbe> => {
  switch (source.type) {
    case "postgres":
      return probePostgresHost(source, targetDatabase?.trim() || source.database)
    case "postgres-container":
      return probePostgresContainer(source, targetDatabase?.trim() || source.database)
    case "sqlite":
      return probeSqliteHost(source)
    case "sqlite-container":
      return probeSqliteContainer(source)
  }
}

const assertDatabaseInspect = (result: ShellResult, database: string): void => {
  if (result.exitCode !== 0) throw new Error(`Failed to inspect database ${database}: ${stderrOf(result)}`)
}

const ensureHostDatabase = async (source: PostgresSource, database: string): Promise<void> => {
  const sql = `SELECT 1 FROM pg_database WHERE datname = '${escapeLiteral(database)}'`
  const result = await $`PGPASSWORD=${source.password} psql -h ${source.host} -p ${String(source.port)} -U ${source.user} -d postgres -t -A -c ${sql}`
    .quiet()
    .nothrow()
  assertDatabaseInspect(result, database)
  if (result.stdout.toString().trim() === "1") return

  const created = await $`PGPASSWORD=${source.password} ${pgBinPath("createdb")} -h ${source.host} -p ${String(source.port)} -U ${source.user} ${database}`
    .quiet()
    .nothrow()
  if (created.exitCode === 0) {
    logger.info({ database }, "created restore target database")
    return
  }
  throw new Error(`Failed to create database ${database}: ${stderrOf(created)}`)
}

const ensureContainerDatabase = async (source: PostgresContainerSource, database: string): Promise<void> => {
  const sql = `SELECT 1 FROM pg_database WHERE datname = '${escapeLiteral(database)}'`
  const result = await $`docker exec ${source.containerName} psql -U ${source.user} -d postgres -t -A -c ${sql}`.quiet().nothrow()
  assertDatabaseInspect(result, database)
  if (result.stdout.toString().trim() === "1") return

  const created = await $`docker exec ${source.containerName} createdb -U ${source.user} ${database}`.quiet().nothrow()
  if (created.exitCode === 0) {
    logger.info({ database, container: source.containerName }, "created restore target database")
    return
  }
  throw new Error(`Failed to create database ${database}: ${stderrOf(created)}`)
}

export { assertDbName, ensureContainerDatabase, ensureHostDatabase, pgBinPath, probeDatabase, stderrOf }
