import type { Destination, RetentionMode } from "@core/types/config"
import type { RestoreJob, RestoreResult, Source } from "@chest-backup/shared"
import { RestoreMode, RestorePhase, RestoreStatus } from "@chest-backup/shared"
import { isPeriodKey } from "@core/backup/periods"
import { listSnapshotFiles } from "@core/restore/snapshots"
import { restoreSnapshot, selectFiles } from "@core/restore/restore"
import { restoreVolume } from "@core/restore/volume"
import { diffFiles } from "@core/restore/diff"
import { FILES_BACKUP_DIR, backupExistingFiles, safetyDirFor } from "@core/restore/safety"
import { findRestoreSource, isDbSource, isVolumeSource, labelSource } from "@core/restore/targets"
import { logger } from "@core/utils/logger"
import type { RestoreJobOptions } from "../../types/store"
import { logStarted } from "./restore-logs"
import {
  applyProgress,
  applyResult,
  clearActiveJob,
  clearJobController,
  createJobId,
  failJob,
  hasRunningJob,
  markCancelled,
  registerJob,
  setJobController,
} from "./restore-jobs"
import { runDatabaseRestore } from "./restore-database-job"

const runFilesRestore = async (
  job: RestoreJob,
  dest: Destination,
  options: RestoreJobOptions,
  controller: AbortController,
): Promise<RestoreResult> => {
  if (options.safetyBackup && !options.dryRun) {
    const available = await listSnapshotFiles(dest, job.periodKey)
    const selection = selectFiles(available, options.files)
    const copied = backupExistingFiles(diffFiles(selection.selected, job.targetRoot), safetyDirFor(job.id), FILES_BACKUP_DIR)
    logger.info({ copied, safetyDir: safetyDirFor(job.id) }, "pre-restore file backup created")
  }

  return restoreSnapshot(
    dest,
    job.periodKey,
    { files: options.files, targetRoot: job.targetRoot, overwrite: options.overwrite, dryRun: options.dryRun },
    controller,
    (event) => {
      applyProgress(job, event)
    },
  )
}

const runVolumeRestore = async (
  job: RestoreJob,
  dest: Destination,
  options: RestoreJobOptions,
  sources: Source[],
  controller: AbortController,
): Promise<RestoreResult> => {
  const source = findRestoreSource(sources, options.sourceId)
  if (!isVolumeSource(source)) throw new Error("The selected source is not a container volume")

  return restoreVolume({
    dest,
    periodKey: job.periodKey,
    source,
    files: await listSnapshotFiles(dest, job.periodKey),
    selected: options.files,
    overwrite: options.overwrite ?? true,
    dryRun: options.dryRun ?? false,
    safetyBackup: options.safetyBackup,
    safetyDir: safetyDirFor(job.id),
    controller,
    onProgress: (event) => {
      applyProgress(job, event)
    },
  })
}

const runJob = async (job: RestoreJob, dest: Destination, options: RestoreJobOptions, sources: Source[]): Promise<void> => {
  const controller = new AbortController()
  setJobController(job.id, controller)
  try {
    job.phase = RestorePhase.Restoring
    const result =
      job.mode === RestoreMode.Database
        ? await runDatabaseRestore(job, dest, options, sources, controller)
        : job.mode === RestoreMode.Volume
          ? await runVolumeRestore(job, dest, options, sources, controller)
          : await runFilesRestore(job, dest, options, controller)
    if (controller.signal.aborted) markCancelled(job)
    else applyResult(job, result)
  } catch (err) {
    if (controller.signal.aborted) markCancelled(job)
    else failJob(job, err)
  } finally {
    clearJobController(job.id)
    clearActiveJob(job.id)
  }
}

const jobTarget = (mode: RestoreMode, source: Source | undefined, options: RestoreJobOptions): string => {
  if (mode === RestoreMode.Files) return options.targetRoot?.trim() || "/"
  if (mode === RestoreMode.Volume) return source?.volumePath ?? "/"
  return options.database?.trim() || source?.database || source?.path || source?.dbPath || ""
}

const resolveRestoreSource = (mode: RestoreMode, options: RestoreJobOptions, sources: Source[]): Source | undefined => {
  if (mode === RestoreMode.Files) return undefined
  return findRestoreSource(sources, options.sourceId)
}

const validateRestoreSource = (source: Source | undefined, mode: RestoreMode): void => {
  if (source && mode === RestoreMode.Database && !isDbSource(source)) throw new Error("The selected source is not a database")
  if (source && mode === RestoreMode.Volume && !isVolumeSource(source)) throw new Error("The selected source is not a container volume")
}

const createRestoreJob = (dest: Destination, periodKey: string, options: RestoreJobOptions, source: Source | undefined): RestoreJob => ({
  id: createJobId(),
  status: RestoreStatus.Running,
  phase: RestorePhase.Queued,
  mode: options.mode,
  destinationId: dest.id ?? dest.path,
  destinationName: dest.name,
  destinationPath: dest.path,
  destinationType: dest.type,
  periodKey,
  ...(source?.id ? { sourceId: source.id } : {}),
  ...(source ? { sourceLabel: labelSource(source) } : {}),
  ...(options.database ? { database: options.database } : {}),
  targetRoot: jobTarget(options.mode, source, options),
  overwrite: options.overwrite ?? true,
  dryRun: options.dryRun ?? false,
  safetyBackup: options.safetyBackup,
  startedAt: new Date().toISOString(),
  totalFiles: 0,
  completedFiles: 0,
  restoredCount: 0,
  skippedCount: 0,
  failedCount: 0,
  totalBytes: 0,
  restoredBytes: 0,
  currentFileBytes: 0,
  currentFileTotal: 0,
  speed: 0,
  files: [],
  errors: [],
})

const startRestoreJob = (
  dest: Destination,
  periodKey: string,
  options: RestoreJobOptions,
  retentionMode: RetentionMode,
  sources: Source[],
): RestoreJob => {
  if (hasRunningJob()) throw new Error("A restore is already running")
  if (!isPeriodKey(retentionMode, periodKey)) throw new Error(`Invalid snapshot key: ${periodKey}`)

  const source = resolveRestoreSource(options.mode, options, sources)
  validateRestoreSource(source, options.mode)
  const job = createRestoreJob(dest, periodKey, options, source)
  registerJob(job)
  logStarted(job)
  void runJob(job, dest, options, sources)
  return job
}

export { startRestoreJob }
