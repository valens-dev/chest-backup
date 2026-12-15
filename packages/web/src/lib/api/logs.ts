import type { LogEntry, SystemInfo, LogStats } from "@chest-backup/shared"
import type { ClearLogsResult, LogQuery, Paginated } from "@/types/api"
import { apiFetch, toParams } from "./core"

const fetchLogs = (query: LogQuery = {}) =>
  apiFetch<Paginated<LogEntry>>(
    `/api/logs${toParams({
      level: query.level,
      levels: query.levels?.length ? query.levels.join(",") : undefined,
      search: query.search,
      runId: query.runId,
      since: query.since,
      page: query.page ?? 1,
      limit: query.limit ?? 200,
    })}`,
  )

const fetchLogStats = () => apiFetch<LogStats>("/api/logs/stats")
const clearStoredLogs = () => apiFetch<ClearLogsResult>("/api/logs", { method: "DELETE" })
const fetchSystem = () => apiFetch<SystemInfo>("/api/system")

export { fetchLogs, fetchLogStats, clearStoredLogs, fetchSystem }
