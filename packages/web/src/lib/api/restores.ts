import type { RestoreJob, RestorePlan, RestorePlanRequest, RestoreRequest, RestoreSnapshot, RestoreSnapshotFile, RestoreTargets } from "@chest-backup/shared"
import type { RestoreSnapshotCount } from "@/types/restore-page"
import { apiFetch } from "./core"

const fetchRestoreSnapshots = (destinationId: string) =>
  apiFetch<RestoreSnapshot[]>(`/api/restores/snapshots?destinationId=${encodeURIComponent(destinationId)}`)

const fetchRestoreSnapshotCount = (destinationId: string, periodKey: string) =>
  apiFetch<RestoreSnapshotCount>(
    `/api/restores/snapshots/${encodeURIComponent(destinationId)}/count?periodKey=${encodeURIComponent(periodKey)}`,
  )

const fetchRestoreSnapshotFiles = (destinationId: string, periodKey: string) =>
  apiFetch<RestoreSnapshotFile[]>(`/api/restores/snapshots/${encodeURIComponent(destinationId)}/${encodeURIComponent(periodKey)}/files`)

const fetchRestoreTargets = (destinationId: string, periodKey: string) =>
  apiFetch<RestoreTargets>(`/api/restores/snapshots/${encodeURIComponent(destinationId)}/${encodeURIComponent(periodKey)}/targets`)

const fetchRestorePlan = (data: RestorePlanRequest) => apiFetch<RestorePlan>("/api/restores/plan", { method: "POST", body: JSON.stringify(data) })
const startRestore = (data: RestoreRequest) => apiFetch<RestoreJob>("/api/restores", { method: "POST", body: JSON.stringify(data) })
const cancelRestore = (id: string) => apiFetch<RestoreJob>(`/api/restores/${encodeURIComponent(id)}/cancel`, { method: "POST" })
const fetchRestoreJob = (id: string) => apiFetch<RestoreJob>(`/api/restores/jobs/${encodeURIComponent(id)}`)
const fetchActiveRestore = () => apiFetch<RestoreJob | null>("/api/restores/active")

export { fetchRestoreSnapshots, fetchRestoreSnapshotCount, fetchRestoreSnapshotFiles, fetchRestoreTargets, fetchRestorePlan, startRestore, cancelRestore, fetchRestoreJob, fetchActiveRestore }
