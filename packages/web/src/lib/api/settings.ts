import type {
  ExcludeSettings,
  ExcludeUpdateData,
  NotificationInfo,
  NotificationTestResult,
  NotificationUpdateData,
  RetentionSettings,
  ScheduleUpdateData,
} from "@/types/mutations"
import type { ScheduleInfo } from "@/types/api"
import { apiFetch } from "./core"

const fetchSchedule = () => apiFetch<ScheduleInfo>("/api/schedule")
const updateSchedule = (data: ScheduleUpdateData) => apiFetch<ScheduleInfo>("/api/schedule", { method: "PUT", body: JSON.stringify(data) })
const fetchRetention = () => apiFetch<RetentionSettings>("/api/retention")
const updateRetention = (data: RetentionSettings) => apiFetch<RetentionSettings>("/api/retention", { method: "PUT", body: JSON.stringify(data) })
const fetchExclude = () => apiFetch<ExcludeSettings>("/api/exclude")
const updateExclude = (data: ExcludeUpdateData) => apiFetch<ExcludeSettings>("/api/exclude", { method: "PUT", body: JSON.stringify(data) })
const fetchNotifications = () => apiFetch<NotificationInfo>("/api/notifications")
const updateNotifications = (data: NotificationUpdateData) =>
  apiFetch<NotificationInfo>("/api/notifications", { method: "PUT", body: JSON.stringify(data) })
const testNotification = (webhookUrl: string) =>
  apiFetch<NotificationTestResult>("/api/notifications/test", { method: "POST", body: JSON.stringify({ webhookUrl }) })

export { fetchSchedule, updateSchedule, fetchRetention, updateRetention, fetchExclude, updateExclude, fetchNotifications, updateNotifications, testNotification }
