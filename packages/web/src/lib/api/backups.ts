import type { BackupRecord, RunStats, ApiResponse } from "@chest-backup/shared"
import type { BackupRunProgress } from "@/types/backup"
import type { Paginated, RunQuery, TriggerBackupResult } from "@/types/api"
import { BASE_URL, apiFetch, getAuthHeader, toApiError, toParams } from "./core"

const fetchBackups = (query: RunQuery = {}) =>
  apiFetch<Paginated<BackupRecord>>(
    `/api/backups${toParams({
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      status: query.status,
      trigger: query.trigger,
      destinationId: query.destinationId,
      search: query.search,
      from: query.from,
      to: query.to,
      sort: query.sort,
    })}`,
  )

const fetchBackupStats = (query: RunQuery = {}) =>
  apiFetch<RunStats>(
    `/api/backups/stats${toParams({
      status: query.status,
      trigger: query.trigger,
      destinationId: query.destinationId,
      search: query.search,
      from: query.from,
      to: query.to,
    })}`,
  )

const triggerBackup = () => apiFetch<TriggerBackupResult>("/api/backups/run", { method: "POST" })

const fetchBackupProgress = async (): Promise<BackupRunProgress | null> => {
  const auth = getAuthHeader()
  const response = await fetch(`${BASE_URL}/api/backups/progress`, { headers: auth ? { Authorization: auth } : {} })
  if (!response.ok) throw toApiError(null, response.status)
  const json = (await response.json()) as ApiResponse<BackupRunProgress | null>
  if (!json.success) throw toApiError(json, response.status)
  return json.data ?? null
}

export { fetchBackups, fetchBackupStats, triggerBackup, fetchBackupProgress }
