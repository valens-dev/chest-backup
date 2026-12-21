import { $ } from "bun"
import { existsSync, statSync } from "node:fs"
import { join } from "node:path"
import type { ParsedConnString, PostgresContainerSource, PostgresSource, Source } from "../types/config"
import { logger } from "../utils/logger"
import { slugify } from "../utils/slug"
import { resolvePostgresTool } from "../utils/platform"

const UNMETADATA = "cluster"

const assertDumpWritten = (outputPath: string, label: string): void => {
  if (!existsSync(outputPath)) throw new Error(`dump file was not created for ${label}: ${outputPath}`)
  const size = statSync(outputPath).size
  if (size === 0) throw new Error(`dump file is empty for ${label}: ${outputPath}`)
}

const getPgDumpPath = (): string => resolvePostgresTool("pg_dump")

const parseConnString = (connString: string): ParsedConnString => {
  const url = new URL(connString)
  return {
    host: url.hostname,
    port: parseInt(url.port, 10),
    user: url.username,
    password: url.password,
  }
}

const detectServerVersion = async (connString: string): Promise<number> => {
  try {
    const psql = resolvePostgresTool("psql")
    const result = await $`${psql} ${connString} -t -A -c "SHOW server_version_num;"`.quiet().text()
    const versionNum = parseInt(result.trim(), 10)
    return Math.floor(versionNum / 10000)
  } catch {
    const sanitized = new URL(connString)
    sanitized.password = "***"
    logger.debug({ connString: sanitized.toString() }, "failed to detect server version, using fallback")
    return 18
  }
}

const dumpHostDatabase = async (connString: string, dbName: string | undefined, outputPath: string): Promise<void> => {
  const pgDump = getPgDumpPath()
  const serverVersion = await detectServerVersion(connString)
  logger.info({ serverVersion, pgDump }, "detected host database server version")

  if (dbName) await $`${pgDump} ${connString} -Fc -f ${outputPath}`.quiet()
  else {
    const { host, port, user, password } = parseConnString(connString)
    const pgDumpAll = resolvePostgresTool("pg_dumpall")
    await $`PGPASSWORD=${password} ${pgDumpAll} -h ${host} -p ${String(port)} -U ${user} -f ${outputPath}`.quiet()
  }
  logger.info({ outputPath, serverVersion }, "host database dump completed")
}

const hostDumpName = (source: PostgresSource): string =>
  `db-dump-${slugify(`${source.host}-${String(source.port)}-${source.database}`, UNMETADATA)}.dump`

const containerDumpName = (source: PostgresContainerSource): string =>
  `db-dump-${slugify(`${source.containerName}-${source.database}`, UNMETADATA)}.dump`

const postgresDumpName = (source: PostgresSource | PostgresContainerSource): string =>
  source.type === "postgres" ? hostDumpName(source) : containerDumpName(source)

const dumpDockerDatabase = async (
  containerName: string,
  dbName: string | undefined,
  user: string | undefined,
  _password: string,
  outputPath: string,
): Promise<void> => {
  const tmpPath = `/tmp/db-dump-${crypto.randomUUID()}.dump`

  try {
    if (dbName) await $`docker exec ${containerName} pg_dump -U ${user} -d ${dbName} -Fc -f ${tmpPath}`.quiet()
    else await $`docker exec ${containerName} pg_dumpall -U ${user} -f ${tmpPath}`.quiet()

    await $`docker cp ${containerName}:${tmpPath} ${outputPath}`.quiet()
    await $`docker exec ${containerName} rm -f ${tmpPath}`.quiet()

    logger.info({ outputPath }, "docker database dump completed")
  } catch (err) {
    await $`docker exec ${containerName} rm -f ${tmpPath}`.nothrow().quiet()
    throw err
  }
}

const dumpSinglePostgresSource = async (
  source: PostgresSource,
  tempFiles: string[],
  tempDir: string,
  errors: string[],
): Promise<string | null> => {
  const outputPath = join(tempDir, hostDumpName(source))
  tempFiles.push(outputPath)
  try {
    await dumpHostDatabase(
      `postgresql://${source.user}:${source.password}@${source.host}:${String(source.port)}/${source.database}`,
      source.database,
      outputPath,
    )
    assertDumpWritten(outputPath, `postgres source ${source.database}`)
    return outputPath
  } catch (err) {
    const message = `Postgres dump failed for ${source.database}: ${String(err)}`
    logger.error({ source: source.database, err }, "postgres dump failed")
    errors.push(message)
    return null
  }
}

const keepPostgresSource = (seen: Set<string>, source: PostgresSource): boolean => {
  const name = hostDumpName(source)
  if (seen.has(name)) {
    logger.warn({ source: source.database, name }, "duplicate postgres source, dumping once")
    return false
  }
  seen.add(name)
  return true
}

const dedupePostgresSources = (sources: PostgresSource[]): PostgresSource[] => {
  const seen = new Set<string>()
  return sources.filter((source) => keepPostgresSource(seen, source))
}

const dumpPostgresSources = async (sources: Source[], tempFiles: string[], tempDir: string, errors: string[]): Promise<string[]> => {
  const postgresSources = dedupePostgresSources(sources.filter((s): s is PostgresSource => s.type === "postgres"))
  if (!postgresSources.length) return []

  const results = await Promise.all(postgresSources.map((s) => dumpSinglePostgresSource(s, tempFiles, tempDir, errors)))
  return results.filter((r): r is string => r !== null)
}

const dumpSingleContainerSource = async (
  source: PostgresContainerSource,
  tempFiles: string[],
  tempDir: string,
  errors: string[],
): Promise<string | null> => {
  const outputPath = join(tempDir, containerDumpName(source))
  tempFiles.push(outputPath)
  try {
    await dumpDockerDatabase(source.containerName, source.database, source.user, source.password, outputPath)
    assertDumpWritten(outputPath, `postgres container ${source.containerName}/${source.database}`)
    return outputPath
  } catch (err) {
    const message = `Postgres container dump failed for ${source.containerName}/${source.database}: ${String(err)}`
    logger.error({ source: source.containerName, err }, "container postgres dump failed")
    errors.push(message)
    return null
  }
}

const dumpPostgresContainerSources = async (sources: Source[], tempFiles: string[], tempDir: string, errors: string[]): Promise<string[]> => {
  const containerSources = sources.filter((s): s is PostgresContainerSource => s.type === "postgres-container")
  if (!containerSources.length) return []

  const results = await Promise.all(containerSources.map((s) => dumpSingleContainerSource(s, tempFiles, tempDir, errors)))
  return results.filter((r): r is string => r !== null)
}

export { dumpHostDatabase, dumpDockerDatabase, dumpPostgresSources, dumpPostgresContainerSources, postgresDumpName, getPgDumpPath }
