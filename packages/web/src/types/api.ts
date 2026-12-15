import type { LogLevel, ResourceUsage, RunSort, RunStatus, RunTrigger } from "@chest-backup/shared"

interface ApiErrorBody {
  error?: string
  message?: string
  code?: string
}

interface ApiQueryParams {
  [key: string]: string | number | null | undefined
}

interface Paginated<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

interface RunQuery {
  page?: number
  limit?: number
  status?: RunStatus | null
  trigger?: RunTrigger | null
  destinationId?: string | null
  search?: string
  from?: string
  to?: string
  sort?: RunSort
}

interface LogQuery {
  level?: LogLevel | null
  levels?: LogLevel[]
  search?: string
  runId?: string
  since?: string
  page?: number
  limit?: number
}

interface TriggerBackupResult {
  triggered: boolean
  runId: string
}

interface ClearLogsResult {
  cleared: boolean
}

interface ScheduleInfo {
  schedule: string
  enabled: boolean
  lastRun?: string
  nextRun?: string
}

interface LogStats {
  total: number
  debug: number
  info: number
  warn: number
  error: number
  fatal: number
}

interface SystemInfo {
  status: string
  uptime: number
  version: string
  cpuUsage: number
  memoryUsage: ResourceUsage
  diskUsage: ResourceUsage
}

export type { ApiErrorBody, ApiQueryParams, TriggerBackupResult, ClearLogsResult, Paginated, RunQuery, LogQuery, ScheduleInfo, LogStats, SystemInfo }
