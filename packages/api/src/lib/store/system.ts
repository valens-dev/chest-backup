import type { CpuTimes } from "../../types/api"
import { existsSync, readFileSync, statfsSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { totalmem, freemem, uptime as osUptime, cpus } from "node:os"
import type { SystemInfo } from "@chest-backup/shared"
import { parse } from "node:path"

interface RootPackage {
  name?: string
  version?: string
}

const findRootPackageJson = (startDir: string): string | null => {
  let dir = startDir

  for (let i = 0; i < 8; i++) {
    const candidate = join(dir, "package.json")
    if (existsSync(candidate)) {
      try {
        const pkg = JSON.parse(readFileSync(candidate, "utf-8")) as RootPackage
        if (pkg.name === "@chest-backup/monorepo") return candidate
      } catch {
        // ignore malformed package.json and keep walking up
      }
    }
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }

  return null
}

const getAppVersion = (): string => {
  const rootPkg = findRootPackageJson(resolve(import.meta.dirname, ".."))
  if (!rootPkg) {
    console.warn("failed to locate monorepo package.json for version")
    return "unknown"
  }
  try {
    const pkg = JSON.parse(readFileSync(rootPkg, "utf-8")) as RootPackage
    return pkg.version ?? "unknown"
  } catch {
    console.warn("failed to read app version from root package.json")
    return "unknown"
  }
}

let prevCpuTimes: CpuTimes | null = null

const readCpuTimes = (): CpuTimes | null => {
  try {
    const times = cpus()
    if (!times.length) return null
    let total = 0
    let idle = 0
    for (const cpu of times) {
      total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq
      idle += cpu.times.idle
    }
    return { total, idle }
  } catch {
    return null
  }
}

const getCpuUsage = (): number => {
  try {
    const current = readCpuTimes()
    if (!current || !prevCpuTimes) {
      prevCpuTimes = current
      return 0
    }

    const totalDelta = current.total - prevCpuTimes.total
    const idleDelta = current.idle - prevCpuTimes.idle
    prevCpuTimes = current

    if (totalDelta <= 0) return 0

    return Math.min(100, Math.round(((totalDelta - idleDelta) / totalDelta) * 100))
  } catch {
    console.warn("failed to read CPU stats")
    return 0
  }
}

const diskRoot = (): string => (process.platform === "win32" ? parse(process.cwd()).root : "/")

const readDiskUsage = (): { used: number; total: number } => {
  try {
    const stats = statfsSync(diskRoot())
    const total = stats.blocks * stats.bsize
    const free = stats.bavail * stats.bsize
    return { used: Math.max(0, total - free), total }
  } catch {
    console.warn("failed to read disk stats")
    return { used: 0, total: 0 }
  }
}

const getSystem = (): SystemInfo => {
  const cpuPercent = getCpuUsage()
  const totalMem = totalmem()
  const freeMem = freemem()
  const disk = readDiskUsage()

  return {
    version: getAppVersion(),
    uptime: Math.floor(osUptime()),
    status: "running",
    cpuUsage: cpuPercent,
    memoryUsage: { used: totalMem - freeMem, total: totalMem },
    diskUsage: disk,
  }
}

export { getSystem }
