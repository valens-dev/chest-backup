import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import type { Config, Source } from "../types/config"
import { stableId } from "@chest-backup/shared"
import { ConfigSchema } from "./schema"
import { configureBandwidthLimit } from "../utils/bandwidth"
import { defaultConfigPath, expandHomePath, resolveTempDir } from "../utils/platform"

const loadEnvFile = (configPath: string): void => {
  const envPath = join(dirname(configPath), ".env")
  if (!existsSync(envPath)) return
  const lines = readFileSync(envPath, "utf-8").split(/\r?\n/)

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const separator = trimmed.indexOf("=")
    if (separator <= 0) continue
    const key = trimmed.slice(0, separator).trim()
    if (!key || process.env[key] !== undefined) continue
    let value = trimmed.slice(separator + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    process.env[key] = value
  }
}

const expandSources = (config: Config): Config => ({
  ...config,
  tempDir: resolveTempDir(config.tempDir),
  sources: [
    ...config.paths.map((path): Source => ({ type: "path", path: expandHomePath(path) })),
    ...config.sqlite.map((path): Source => ({ type: "sqlite", path: expandHomePath(path) })),
    ...config.sources,
  ],
})

const withStableIds = (config: Config): Config => ({
  ...config,
  destinations: config.destinations.map((d) => (d.id ? d : { ...d, id: stableId(d as unknown as Record<string, unknown>) })),
})

const resolveEnvVars = (value: unknown): unknown => {
  if (typeof value === "string") {
    return value.replace(/\$\{(\w+)\}/g, (_match: string, name: string) => {
      if (!(name in process.env)) throw new Error(`Environment variable "${name}" is not set (referenced in config)`)
      return process.env[name] as string
    })
  }
  if (Array.isArray(value)) return value.map(resolveEnvVars)
  if (value !== null && typeof value === "object") {
    const obj: Record<string, unknown> = {}

    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      obj[k] = resolveEnvVars(v)
    }
    return obj
  }
  return value
}

const loadConfig = (path?: string): Config => {
  const configPath = path ? expandHomePath(path) : defaultConfigPath()
  loadEnvFile(configPath)
  const raw = readFileSync(configPath, "utf-8")
  const parsed: unknown = resolveEnvVars(JSON.parse(raw))
  const result = ConfigSchema.safeParse(parsed)

  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n")
    throw new Error(`Config validation failed:\n${issues}`)
  }

  const config = expandSources(withStableIds(result.data))
  configureBandwidthLimit(config.bandwidthLimit)
  return config
}

export { loadConfig }
