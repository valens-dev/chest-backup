type MutationBody = Record<string, unknown>

interface SourceMutationData {
  id: string
  data: Record<string, unknown>
}

interface ScheduleUpdateData {
  schedule: string
  enabled: boolean
}

type RetentionMode = "months" | "weeks" | "forever"

interface RetentionSettings {
  globalRetention: number
  retentionMode: RetentionMode
}

type RetentionUpdateData = RetentionSettings

interface DiscordNotification {
  webhookUrl: string
  enabled: boolean
}

interface NotificationInfo {
  discord?: DiscordNotification
}

type NotificationUpdateData = NotificationInfo

interface ExcludeSettings {
  patterns: string[]
}

type ExcludeUpdateData = ExcludeSettings

interface NotificationTestResult {
  success: boolean
  message: string
}

export type {
  MutationBody,
  SourceMutationData,
  ScheduleUpdateData,
  RetentionMode,
  RetentionSettings,
  RetentionUpdateData,
  DiscordNotification,
  NotificationInfo,
  NotificationUpdateData,
  ExcludeUpdateData,
  ExcludeSettings,
  NotificationTestResult,
}
