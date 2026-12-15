import { Hono } from "hono"
import { RestoreRequestSchema } from "../lib/validation"
import { findDestinationById, getRetention, getSources } from "../lib/store"
import { cancelRestoreJob, getActiveRestoreJob, getRestoreJob } from "../lib/store/restore-jobs"
import { startRestoreJob } from "../lib/store/restore-run"
import { notFound, validateBody } from "../lib/routes"
import { assertSnapshotKey, countSnapshotFiles, listSnapshotFiles, listSnapshots } from "@core/restore/snapshots"
import { collectRestoreTargets } from "@core/restore/targets"
import { computeRestorePlan } from "@core/restore/plan"
import { SFTP_SCAN_TIMEOUT_MS, withTimeout } from "@core/utils/timeout"

const restores = new Hono()

restores.get("/snapshots", async (c) => {
  const destinationId = c.req.query("destinationId")
  if (!destinationId) return c.json({ success: false, error: "destinationId is required" }, 400)

  const destination = findDestinationById(destinationId)
  if (!destination) return notFound(c, "Destination")

  const { retentionMode } = getRetention()
  try {
    const data = await withTimeout(listSnapshots(destination, retentionMode), SFTP_SCAN_TIMEOUT_MS, [])
    return c.json({ success: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return c.json({ success: false, error: `Failed to list snapshots: ${message}` }, 502)
  }
})

restores.get("/snapshots/:destinationId/count", async (c) => {
  const destination = findDestinationById(c.req.param("destinationId"))
  if (!destination) return notFound(c, "Destination")

  const periodKey = c.req.query("periodKey") ?? ""
  try {
    assertSnapshotKey(periodKey)
    const data = await withTimeout(countSnapshotFiles(destination, periodKey), SFTP_SCAN_TIMEOUT_MS, { fileCount: 0, totalSize: 0 })
    return c.json({ success: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return c.json({ success: false, error: `Failed to count snapshot files: ${message}` }, 502)
  }
})

restores.get("/snapshots/:destinationId/:periodKey/files", async (c) => {
  const destination = findDestinationById(c.req.param("destinationId"))
  if (!destination) return notFound(c, "Destination")

  try {
    assertSnapshotKey(c.req.param("periodKey"))
  } catch (err) {
    return c.json({ success: false, error: err instanceof Error ? err.message : String(err) }, 400)
  }

  const data = await listSnapshotFiles(destination, c.req.param("periodKey"))
  return c.json({ success: true, data })
})

restores.get("/snapshots/:destinationId/:periodKey/targets", async (c) => {
  const destination = findDestinationById(c.req.param("destinationId"))
  if (!destination) return notFound(c, "Destination")

  try {
    assertSnapshotKey(c.req.param("periodKey"))
  } catch (err) {
    return c.json({ success: false, error: err instanceof Error ? err.message : String(err) }, 400)
  }

  try {
    const files = await listSnapshotFiles(destination, c.req.param("periodKey"))
    return c.json({ success: true, data: collectRestoreTargets(getSources(), files) })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return c.json({ success: false, error: `Failed to inspect restore targets: ${message}` }, 502)
  }
})

restores.post("/plan", async (c) => {
  const result = await validateBody(RestoreRequestSchema, c)
  if (!result.ok) return result.error

  const destination = findDestinationById(result.data.destinationId)
  if (!destination) return notFound(c, "Destination")

  try {
    const files = await listSnapshotFiles(destination, result.data.periodKey)
    const plan = await computeRestorePlan({
      mode: result.data.mode,
      dest: destination,
      periodKey: result.data.periodKey,
      sources: getSources(),
      files,
      targetRoot: result.data.targetRoot?.trim() || "/",
      ...(result.data.sourceId ? { sourceId: result.data.sourceId } : {}),
      ...(result.data.database ? { database: result.data.database } : {}),
    })
    return c.json({ success: true, data: plan })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return c.json({ success: false, error: message }, 400)
  }
})

restores.post("/:id/cancel", (c) => {
  const job = cancelRestoreJob(c.req.param("id"))
  if (!job) return notFound(c, "Restore job")
  return c.json({ success: true, data: job })
})

restores.get("/active", (c) => c.json({ success: true, data: getActiveRestoreJob() }))

restores.get("/jobs/:id", (c) => {
  const job = getRestoreJob(c.req.param("id"))
  if (!job) return notFound(c, "Restore job")
  return c.json({ success: true, data: job })
})

restores.post("/", async (c) => {
  const result = await validateBody(RestoreRequestSchema, c)
  if (!result.ok) return result.error

  const destination = findDestinationById(result.data.destinationId)
  if (!destination) return notFound(c, "Destination")

  try {
    const job = startRestoreJob(
      destination,
      result.data.periodKey,
      {
        mode: result.data.mode,
        files: result.data.files,
        targetRoot: result.data.targetRoot,
        overwrite: result.data.overwrite,
        dryRun: result.data.dryRun,
        safetyBackup: result.data.safetyBackup,
        ...(result.data.sourceId ? { sourceId: result.data.sourceId } : {}),
        ...(result.data.database ? { database: result.data.database } : {}),
      },
      getRetention().retentionMode,
      getSources(),
    )
    return c.json({ success: true, data: job }, 202)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return c.json({ success: false, error: message }, 409)
  }
})

export { restores }
