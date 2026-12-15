import type { DestinationType } from "./enums"

interface EntityFields {
  id: string
  name?: string
  createdAt: string
  updatedAt: string
}

interface ConnectionFields {
  host?: string
  port?: number
  user?: string
  password?: string
}

interface Source extends EntityFields, ConnectionFields {
  type: "path" | "postgres" | "postgres-container" | "container-volume" | "sqlite" | "sqlite-container"
  path?: string
  isFile?: boolean
  database?: string
  containerName?: string
  containers?: string[]
  volumePath?: string
  include?: string[]
  dbPath?: string
}

interface Destination extends EntityFields, ConnectionFields {
  type: DestinationType
  path: string
  privateKey?: string
  region?: string
  accessKeyId?: string
  secretAccessKey?: string
  parallel?: boolean
  timeout?: number
  skip?: boolean
}

interface Schedule {
  schedule: string
  enabled: boolean
  lastRun?: string
  nextRun?: string
}

interface NotificationConfig {
  discord?: {
    webhookUrl: string
    enabled: boolean
  }
}

interface ContainerVolume {
  type: string
  source: string
  destination: string
  name?: string
  rw: boolean
}

interface SourceExclusion {
  path: string
  total: number
  excluded: number
}

interface SourceExclusions {
  patterns: string[]
  sources: SourceExclusion[]
}

export type { Source, Destination, Schedule, NotificationConfig, ContainerVolume, SourceExclusion, SourceExclusions }
