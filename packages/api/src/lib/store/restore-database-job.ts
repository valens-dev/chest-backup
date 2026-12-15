import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { Destination } from "@core/types/config"
import type { RestoreDatabaseTarget, RestoreJob, RestoreResult, Source } from "@chest-backup/shared"
import type { DatabaseSource } from "@core/types/database"
import { RestoreFileStatus } from "@chest-backup/shared"
import { listSnapshotFiles } from "@core/restore/snapshots"
import { downloadSnapshotFile } from "@core/restore/download"
import { backupCurrentDatabase, restoreDatabase } from "@core/restore/database"
import { safetyDirFor } from "@core/restore/safety"
import { databaseTarget, findRestoreSource, isDbSource } from "@core/restore/targets"
import { logger } from "@core/utils/logger"
import type { RestoreJobOptions } from "../../types/store"
import { applyProgress } from "./restore-jobs"

const databaseResult = (target: RestoreDatabaseTarget, size: number, durationMs: number): RestoreResult => ({
  success: true,
  files: [{ path: target.dumpPath, target: target.database ?? target.path ?? target.label, size, status: RestoreFileStatus.Restored }],
  restoredCount: 1,
  skippedCount: 0,
  failedCount: 0,
  totalFiles: 1,
  totalBytes: size,
  restoredBytes: size,
  durationMs,
  errors: [],
})

const runDatabaseRestore = async (
  job: RestoreJob,
  dest: Destination,
  options: RestoreJobOptions,
  sources: Source[],
  controller: AbortController,
): Promise<RestoreResult> => {
  const startedAt = Date.now()
  const source = findRestoreSource(sources, options.sourceId)
  if (!isDbSource(source)) throw new Error("The selected source is not a database")

  const target = databaseTarget(source, await listSnapshotFiles(dest, job.periodKey))
  if (!target) throw new Error("No database dump for this source was found in the snapshot")

  const workDir = mkdtempSync(join(tmpdir(), "chest-restore-"))
  try {
    const downloaded = await downloadSnapshotFile(dest, job.periodKey, target.dumpPath, workDir, controller, (event) => {
      applyProgress(job, event)
    })

    if (options.safetyBackup && !options.dryRun) {
      const safetyPath = await backupCurrentDatabase(source as DatabaseSource, safetyDirFor(job.id), options.database)
      if (safetyPath) logger.info({ safetyPath }, "pre-restore database backup created")
    }

    if (!options.dryRun) await restoreDatabase(source as DatabaseSource, downloaded.target, options.database)
    return databaseResult(target, downloaded.size, Date.now() - startedAt)
  } finally {
    rmSync(workDir, { recursive: true, force: true })
  }
}

export { runDatabaseRestore }
