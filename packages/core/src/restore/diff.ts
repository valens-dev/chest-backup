import { lstatSync, statSync } from "node:fs"
import { resolve } from "node:path"
import {
  RestoreDatabaseTableStatus,
  RestoreDiffStatus,
  type RestoreDatabaseTableDiff,
  type RestoreDiffFile,
  type RestoreSnapshotFile,
} from "@chest-backup/shared"
import type { DatabaseComparison, DatabaseContentStats, DatabaseTableInfo } from "../types/database"
import type { TargetClassification } from "../types/restore"
import { logger } from "../utils/logger"
import { cleanRelativePath, normalizeBase } from "../utils/mirror"
import { targetPathFor } from "./transfer"

const volumePrefix = (volumePath: string): string => cleanRelativePath(normalizeBase(volumePath))

const classifyTarget = (target: string, snapshotSize: number): TargetClassification => {
  const entry = lstatSync(target, { throwIfNoEntry: false })
  if (!entry) return { currentSize: null, status: RestoreDiffStatus.New }

  const followed = entry.isSymbolicLink() ? statSync(target, { throwIfNoEntry: false }) : entry
  if (!followed?.isFile()) return { currentSize: null, status: RestoreDiffStatus.Conflict }

  return {
    currentSize: followed.size,
    status: followed.size === snapshotSize ? RestoreDiffStatus.Same : RestoreDiffStatus.Changed,
  }
}

const diffFile = (file: RestoreSnapshotFile, targetRoot: string): RestoreDiffFile => {
  try {
    const target = targetPathFor(targetRoot, file.path)
    const classified = classifyTarget(target, file.size)
    return { path: file.path, target, size: file.size, currentSize: classified.currentSize, status: classified.status }
  } catch (err) {
    logger.debug({ path: file.path, err }, "failed to classify restore target")
    return { path: file.path, target: file.path, size: file.size, currentSize: null, status: RestoreDiffStatus.Conflict }
  }
}

const diffFiles = (files: RestoreSnapshotFile[], targetRoot: string): RestoreDiffFile[] => {
  const root = resolve(targetRoot)
  return files.map((file) => diffFile(file, root))
}

const isUnderVolume = (path: string, volumePath: string): boolean => {
  const prefix = volumePrefix(volumePath)
  return prefix.length > 0 && (path === prefix || path.startsWith(`${prefix}/`))
}

const volumeFiles = (files: RestoreSnapshotFile[], volumePath: string): RestoreSnapshotFile[] => files.filter((file) => isUnderVolume(file.path, volumePath))

const newTableDiff = (table: DatabaseTableInfo): RestoreDatabaseTableDiff => ({
  name: table.name,
  snapshotRows: table.rows,
  currentRows: null,
  schemaChanged: false,
  status: RestoreDatabaseTableStatus.New,
})

const removedTableDiff = (table: DatabaseTableInfo): RestoreDatabaseTableDiff => ({
  name: table.name,
  snapshotRows: null,
  currentRows: table.rows,
  schemaChanged: false,
  status: RestoreDatabaseTableStatus.Removed,
})

const matchedTableDiff = (snapshotTable: DatabaseTableInfo, currentTable: DatabaseTableInfo): RestoreDatabaseTableDiff => {
  const schemaChanged = snapshotTable.signature !== currentTable.signature
  const status = schemaChanged || snapshotTable.rows !== currentTable.rows ? RestoreDatabaseTableStatus.Changed : RestoreDatabaseTableStatus.Same
  return { name: snapshotTable.name, snapshotRows: snapshotTable.rows, currentRows: currentTable.rows, schemaChanged, status }
}

const tableDiffFor = (snapshotTable: DatabaseTableInfo | undefined, currentTable: DatabaseTableInfo | undefined): RestoreDatabaseTableDiff => {
  if (!snapshotTable && currentTable) return removedTableDiff(currentTable)
  if (snapshotTable && !currentTable) return newTableDiff(snapshotTable)
  if (snapshotTable && currentTable) return matchedTableDiff(snapshotTable, currentTable)
  throw new Error("Cannot compare database table missing from both states")
}

const compareDatabaseContent = (snapshot: DatabaseContentStats, current: DatabaseContentStats): DatabaseComparison => {
  const snapshotByName = new Map(snapshot.tables.map((table) => [table.name, table]))
  const currentByName = new Map(current.tables.map((table) => [table.name, table]))
  const names = [...new Set([...snapshotByName.keys(), ...currentByName.keys()])].sort((a, b) => a.localeCompare(b))
  const tables = names.map((name) => tableDiffFor(snapshotByName.get(name), currentByName.get(name)))
  const unchanged = tables.every((table) => table.status === RestoreDatabaseTableStatus.Same)
  return { status: unchanged ? RestoreDiffStatus.Same : RestoreDiffStatus.Changed, tables }
}

export { diffFiles, isUnderVolume, volumeFiles, volumePrefix, compareDatabaseContent }
