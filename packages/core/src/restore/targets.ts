import type {
  RestoreDatabaseTarget,
  RestoreDatabaseType,
  RestoreSnapshotFile,
  RestoreTargets,
  RestoreVolumeTarget,
  Source,
} from "@chest-backup/shared"
import type { PostgresContainerSource, PostgresSource, SqliteContainerSource } from "../types/config"
import { postgresDumpName } from "../database/postgres"
import { sqliteDumpName } from "../database/sqlite"
import { volumeFiles } from "./diff"

const DB_TYPES: RestoreDatabaseType[] = ["postgres", "postgres-container", "sqlite", "sqlite-container"]

const isDbSource = (source: Source): boolean => DB_TYPES.includes(source.type as RestoreDatabaseType)

const isVolumeSource = (source: Source): boolean => source.type === "container-volume" && !!source.containerName && !!source.volumePath

const fileName = (path: string): string => path.split("/").pop() ?? path

const dumpNameFor = (source: Source): string | null => {
  if (source.type === "postgres" && source.host && source.port && source.user && source.password && source.database) {
    return postgresDumpName(source as PostgresSource)
  }
  if (source.type === "postgres-container" && source.containerName && source.user && source.password && source.database) {
    return postgresDumpName(source as PostgresContainerSource)
  }
  if (source.type === "sqlite" && source.path) {
    return sqliteDumpName({ type: "sqlite", path: source.path })
  }
  if (source.type === "sqlite-container" && source.containerName && source.dbPath) {
    return sqliteDumpName(source as SqliteContainerSource)
  }
  return null
}

const findDumpFile = (files: RestoreSnapshotFile[], source: Source): RestoreSnapshotFile | null => {
  const name = dumpNameFor(source)
  if (!name) return null
  return files.find((file) => fileName(file.path) === name) ?? null
}

const databaseTarget = (source: Source, files: RestoreSnapshotFile[]): RestoreDatabaseTarget | null => {
  if (!isDbSource(source)) return null
  const dump = findDumpFile(files, source)
  if (!dump) return null

  const target: RestoreDatabaseTarget = {
    sourceId: source.id,
    type: source.type as RestoreDatabaseType,
    label: labelSource(source),
    dumpPath: dump.path,
    dumpSize: dump.size,
  }
  if (source.type === "postgres" || source.type === "postgres-container") target.database = source.database
  if (source.type === "sqlite") target.path = source.path
  if (source.type === "sqlite-container") target.path = source.dbPath
  return target
}

const volumeTarget = (source: Source, files: RestoreSnapshotFile[]): RestoreVolumeTarget | null => {
  if (!isVolumeSource(source)) return null
  const matched = volumeFiles(files, source.volumePath ?? "")
  if (!matched.length) return null
  return {
    sourceId: source.id,
    label: labelSource(source),
    containerName: source.containerName ?? "",
    volumePath: source.volumePath ?? "",
    fileCount: matched.length,
    totalBytes: matched.reduce((acc, file) => acc + file.size, 0),
  }
}

const collectRestoreTargets = (sources: Source[], files: RestoreSnapshotFile[]): RestoreTargets => ({
  databases: sources.map((source) => databaseTarget(source, files)).filter((target): target is RestoreDatabaseTarget => target !== null),
  volumes: sources.map((source) => volumeTarget(source, files)).filter((target): target is RestoreVolumeTarget => target !== null),
})

const labelSource = (source: Source): string => {
  switch (source.type) {
    case "postgres":
      return `PostgreSQL · ${source.database ?? "?"} @ ${source.host ?? "?"}:${String(source.port ?? 5432)}`
    case "postgres-container":
      return `PostgreSQL · ${source.database ?? "?"} @ ${source.containerName ?? "?"}`
    case "sqlite":
      return `SQLite · ${source.path ?? "?"}`
    case "sqlite-container":
      return `SQLite · ${source.containerName ?? "?"}:${source.dbPath ?? "?"}`
    case "container-volume":
      return `Volume · ${source.containerName ?? "?"} (${source.volumePath ?? "?"})`
    default:
      return source.path ?? source.id
  }
}

const findRestoreSource = (sources: Source[], sourceId: string | undefined): Source => {
  if (!sourceId) throw new Error("A source is required for this restore mode")
  const source = sources.find((item) => item.id === sourceId)
  if (!source) throw new Error("Source not found")
  return source
}

export {
  DB_TYPES,
  isDbSource,
  isVolumeSource,
  dumpNameFor,
  findDumpFile,
  databaseTarget,
  volumeTarget,
  collectRestoreTargets,
  labelSource,
  findRestoreSource,
}
