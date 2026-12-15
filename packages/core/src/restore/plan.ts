import {
  RestoreDiffStatus,
  RestoreMode,
  emptyRestoreDiffSummary,
  summarizeRestoreDiff,
  type RestoreDatabasePlan,
  type RestorePlan,
} from "@chest-backup/shared"
import type { DatabaseComparison, DatabaseContentStats, DatabaseInspection, DatabaseSource } from "../types/database"
import type { RestorePlanInput } from "../types/restore"
import { isContainerRunning } from "../docker/manager"
import { inspectCurrentDatabase, inspectSnapshot } from "./database-inspect"
import { probeDatabase } from "./database-probe"
import { compareDatabaseContent, diffFiles, volumeFiles } from "./diff"
import { databaseTarget, findRestoreSource, isDbSource, isVolumeSource, volumeTarget } from "./targets"

const EMPTY_DATABASE_STATS: DatabaseContentStats = { tables: [], totalRows: 0 }

const buildComparison = (
  snapshotInspection: DatabaseInspection,
  currentInspection: DatabaseInspection,
  currentExists: boolean,
  probeFailed: boolean,
): DatabaseComparison | null => {
  if (!snapshotInspection.stats) return null
  if (currentExists) return currentInspection.stats ? compareDatabaseContent(snapshotInspection.stats, currentInspection.stats) : null
  if (probeFailed) return null
  return compareDatabaseContent(snapshotInspection.stats, EMPTY_DATABASE_STATS)
}

const planDatabase = async (input: RestorePlanInput): Promise<RestorePlan> => {
  const source = findRestoreSource(input.sources, input.sourceId)
  if (!isDbSource(source)) throw new Error("The selected source is not a database")
  const target = databaseTarget(source, input.files)
  if (!target) throw new Error("No database dump for this source was found in the snapshot")

  const dbSource = source as DatabaseSource
  const database =
    dbSource.type === "postgres" || dbSource.type === "postgres-container" ? input.database?.trim() || dbSource.database : undefined
  const probe = await probeDatabase(dbSource, database)
  const snapshotInspection = await inspectSnapshot(input, dbSource, target)
  const currentInspection = probe.exists ? await inspectCurrentDatabase(dbSource, database) : { stats: null }
  const comparison = buildComparison(snapshotInspection, currentInspection, probe.exists, !!probe.note)
  const currentKnown = probe.exists ? !!currentInspection.stats : !probe.note
  const currentStats = probe.exists ? currentInspection.stats : null
  const currentNote = probe.note ?? (probe.exists ? currentInspection.note : undefined)
  const status = probe.exists ? comparison?.status : probe.note ? undefined : RestoreDiffStatus.New

  const databasePlan: RestoreDatabasePlan = {
    target,
    currentExists: probe.exists,
    currentSize: probe.size,
    snapshotTableCount: snapshotInspection.stats?.tables.length ?? null,
    snapshotRowCount: snapshotInspection.stats?.totalRows ?? null,
    currentTableCount: currentKnown ? (currentStats?.tables.length ?? 0) : null,
    currentRowCount: currentKnown ? (currentStats?.totalRows ?? 0) : null,
    tables: comparison?.tables ?? [],
    ...(database ? { database } : {}),
    ...(status ? { status } : {}),
    ...(currentNote ? { currentNote } : {}),
    ...(snapshotInspection.note ? { snapshotNote: snapshotInspection.note } : {}),
  }
  return { mode: RestoreMode.Database, files: [], summary: emptyRestoreDiffSummary(), database: databasePlan }
}

const planVolume = async (input: RestorePlanInput): Promise<RestorePlan> => {
  const source = findRestoreSource(input.sources, input.sourceId)
  if (!isVolumeSource(source)) throw new Error("The selected source is not a container volume")
  const target = volumeTarget(source, input.files)
  if (!target) throw new Error("No files from this volume were found in the snapshot")

  const files = diffFiles(volumeFiles(input.files, source.volumePath ?? ""), "/")
  return {
    mode: RestoreMode.Volume,
    files,
    summary: summarizeRestoreDiff(files),
    volume: { target, containerRunning: await isContainerRunning(target.containerName) },
  }
}

const planFiles = (input: RestorePlanInput): RestorePlan => {
  const files = diffFiles(input.files, input.targetRoot)
  return { mode: RestoreMode.Files, files, summary: summarizeRestoreDiff(files) }
}

const computeRestorePlan = async (input: RestorePlanInput): Promise<RestorePlan> => {
  if (input.mode === RestoreMode.Database) return planDatabase(input)
  if (input.mode === RestoreMode.Volume) return planVolume(input)
  return planFiles(input)
}

export { computeRestorePlan }
