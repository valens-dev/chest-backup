import type { RestoreJob } from "@chest-backup/shared"
import { LogLevel, RestoreMode, RestoreStatus } from "@chest-backup/shared"
import { addLogEntry } from "./logs"

const targetLabel = (job: RestoreJob): string => (job.mode === RestoreMode.Files ? job.targetRoot : job.database ?? job.sourceLabel ?? job.targetRoot)

const logStarted = (job: RestoreJob): void => {
  addLogEntry({
    id: `log-${job.id}-start`,
    timestamp: job.startedAt,
    level: LogLevel.Info,
    message: `Restore started (${job.mode}): ${job.destinationName ?? job.destinationPath} (${job.periodKey}) → ${targetLabel(job)}`,
    metadata: {
      jobId: job.id,
      mode: job.mode,
      destinationId: job.destinationId,
      periodKey: job.periodKey,
      targetRoot: job.targetRoot,
      ...(job.sourceId ? { sourceId: job.sourceId } : {}),
      ...(job.database ? { database: job.database } : {}),
    },
  })
}

const logFinished = (job: RestoreJob): void => {
  const outcome = job.status === RestoreStatus.Success ? "completed" : job.status === RestoreStatus.Partial ? "partially completed" : "failed"
  addLogEntry({
    id: `log-${job.id}-finish`,
    timestamp: job.finishedAt ?? new Date().toISOString(),
    level: job.status === RestoreStatus.Failed ? LogLevel.Error : LogLevel.Info,
    message: `Restore ${outcome}: ${String(job.restoredCount)} restored, ${String(job.skippedCount)} skipped, ${String(job.failedCount)} failed`,
    metadata: {
      jobId: job.id,
      destinationId: job.destinationId,
      periodKey: job.periodKey,
      restoredCount: job.restoredCount,
      skippedCount: job.skippedCount,
      failedCount: job.failedCount,
      restoredBytes: job.restoredBytes,
      ...(job.safetyPath ? { safetyPath: job.safetyPath } : {}),
    },
  })
}

export { logStarted, logFinished }
