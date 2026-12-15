import { existsSync } from "node:fs"
import type { RestoreJob, RestoreProgressEvent, RestoreResult } from "@chest-backup/shared"
import { RestorePhase, RestoreStatus } from "@chest-backup/shared"
import { safetyDirFor } from "@core/restore/safety"
import { logger } from "@core/utils/logger"
import { logFinished } from "./restore-logs"

const MAX_JOBS = 25

const jobs = new Map<string, RestoreJob>()
const controllers = new Map<string, AbortController>()
let activeJobId: string | null = null

const createJobId = (): string => `restore-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

const isRunning = (job: RestoreJob | undefined): boolean => job?.status === RestoreStatus.Running

const pruneJobs = (): void => {
  if (jobs.size <= MAX_JOBS) return

  for (const [id, job] of jobs) {
    if (jobs.size <= MAX_JOBS) return
    if (!isRunning(job)) jobs.delete(id)
  }
}

const hasRunningJob = (): boolean => isRunning(activeJobId ? jobs.get(activeJobId) : undefined)

const registerJob = (job: RestoreJob): void => {
  jobs.set(job.id, job)
  activeJobId = job.id
  pruneJobs()
}

const setJobController = (id: string, controller: AbortController): void => {
  controllers.set(id, controller)
}

const clearJobController = (id: string): void => {
  controllers.delete(id)
}

const clearActiveJob = (id: string): void => {
  if (activeJobId === id) activeJobId = null
}

const applyProgress = (job: RestoreJob, event: RestoreProgressEvent): void => {
  Object.assign(job, event)
}

const finalStatus = (result: RestoreResult): RestoreStatus => {
  if (result.success) return RestoreStatus.Success
  return result.restoredCount > 0 ? RestoreStatus.Partial : RestoreStatus.Failed
}

const markSafetyPath = (job: RestoreJob): void => {
  const dir = safetyDirFor(job.id)
  if (existsSync(dir)) job.safetyPath = dir
}

const finishJob = (job: RestoreJob, durationMs: number): void => {
  job.finishedAt = new Date().toISOString()
  job.durationMs = durationMs
  job.currentFileBytes = 0
  job.currentFileTotal = 0
  delete job.currentPath
  markSafetyPath(job)
  logFinished(job)
}

const applyResult = (job: RestoreJob, result: RestoreResult): void => {
  const status = finalStatus(result)
  job.status = status
  job.phase = status === RestoreStatus.Failed ? RestorePhase.Failed : RestorePhase.Completed
  job.totalFiles = result.totalFiles
  job.completedFiles = result.totalFiles
  job.restoredCount = result.restoredCount
  job.skippedCount = result.skippedCount
  job.failedCount = result.failedCount
  job.totalBytes = result.totalBytes
  job.restoredBytes = result.restoredBytes
  job.files = result.files
  job.errors = result.errors
  finishJob(job, result.durationMs)
}

const elapsedSinceStart = (job: RestoreJob): number => (job.startedAt ? Date.now() - Date.parse(job.startedAt) : 0)

const failJob = (job: RestoreJob, err: unknown): void => {
  const message = err instanceof Error ? err.message : String(err)
  job.status = RestoreStatus.Failed
  job.phase = RestorePhase.Failed
  job.errors = [message]
  logger.error({ jobId: job.id, err }, "restore job failed")
  finishJob(job, elapsedSinceStart(job))
}

const markCancelled = (job: RestoreJob): void => {
  job.status = RestoreStatus.Cancelled
  job.phase = RestorePhase.Cancelled
  finishJob(job, elapsedSinceStart(job))
}

const cancelRestoreJob = (id: string): RestoreJob | undefined => {
  const job = jobs.get(id)
  if (!job || !isRunning(job)) return job
  controllers.get(id)?.abort()
  markCancelled(job)
  return job
}

const getRestoreJob = (id: string): RestoreJob | undefined => jobs.get(id)

const getActiveRestoreJob = (): RestoreJob | null => {
  if (activeJobId) {
    const job = jobs.get(activeJobId)
    if (job) return job
  }
  let latest: RestoreJob | undefined

  for (const job of jobs.values()) {
    if (!latest || job.startedAt > latest.startedAt) latest = job
  }
  return latest ?? null
}

export {
  applyProgress,
  applyResult,
  clearActiveJob,
  clearJobController,
  createJobId,
  failJob,
  getActiveRestoreJob,
  getRestoreJob,
  hasRunningJob,
  markCancelled,
  registerJob,
  setJobController,
  cancelRestoreJob,
}
