import type { BandwidthConfig, Retention } from "../../types/api"
import type { ExcludeSettings } from "../../types/api"
import type { Schedule, NotificationConfig } from "@chest-backup/shared"
import { RetentionMode } from "@core/types/config"
import { configureBandwidthLimit } from "@core/utils/bandwidth"
import { CronExpressionParser } from "cron-parser"
import { getConfig, writeConfig } from "./config"
import { invalidateSourceExclusions } from "./exclusions"
import { readBackupHistory } from "./backups"

const computeNextRun = (expression: string): string | undefined => {
  if (!expression) return undefined
  try {
    return new Date(CronExpressionParser.parse(expression).next().getTime()).toISOString()
  } catch {
    return undefined
  }
}

const getSchedule = (): Schedule => {
  const { config } = getConfig()
  const expression = config.schedule ?? ""
  const latest = readBackupHistory().at(0)

  return {
    schedule: expression,
    enabled: true,
    ...(latest?.startedAt ? { lastRun: latest.startedAt } : {}),
    ...(computeNextRun(expression) ? { nextRun: computeNextRun(expression) } : {}),
  }
}

const updateSchedule = (data: Partial<Schedule>): Schedule => {
  const { config } = getConfig()
  if (data.schedule !== undefined) config.schedule = data.schedule
  writeConfig(config)
  return getSchedule()
}

const getRetention = (): Retention => {
  const { config } = getConfig()
  return { globalRetention: config.retention ?? 7, retentionMode: config.retentionMode ?? RetentionMode.Monthly }
}

const updateRetention = (data: Retention): Retention => {
  const { config } = getConfig()
  config.retention = data.globalRetention
  config.retentionMode = data.retentionMode
  writeConfig(config)
  return getRetention()
}

const getExclude = (): ExcludeSettings => ({ patterns: getConfig().config.exclude ?? [] })

const getBandwidth = (): BandwidthConfig => ({ limitKbps: getConfig().config.bandwidthLimit ?? 0 })

const updateBandwidth = (data: BandwidthConfig): BandwidthConfig => {
  const { config } = getConfig()
  config.bandwidthLimit = data.limitKbps
  writeConfig(config)
  configureBandwidthLimit(data.limitKbps)
  return getBandwidth()
}

const updateExclude = (data: ExcludeSettings): ExcludeSettings => {
  const { config } = getConfig()
  config.exclude = data.patterns
  writeConfig(config)
  invalidateSourceExclusions()
  return getExclude()
}

const getNotifications = (): NotificationConfig => {  const { config } = getConfig()
  const discordConfig = config.notifications?.discord
  return {
    discord: discordConfig ? { webhookUrl: discordConfig.webhookUrl ?? "", enabled: true } : undefined,
  }
}

const updateNotifications = (data: Partial<NotificationConfig>): NotificationConfig => {
  const { config } = getConfig()
  if (data.discord) {
    if (!config.notifications) config.notifications = {}
    config.notifications.discord = { webhookUrl: data.discord.webhookUrl }
  }
  writeConfig(config)
  return getNotifications()
}

export {
  getSchedule,
  updateSchedule,
  getRetention,
  updateRetention,
  getExclude,
  updateExclude,
  getBandwidth,
  updateBandwidth,
  getNotifications,
  updateNotifications,
}
