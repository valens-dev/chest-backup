import { Transform, Writable } from "node:stream"
import { createWriteStream } from "node:fs"
import { once } from "node:events"

const BYTES_PER_KB = 1024
const SLICE_TARGET_MS = 100
const MIN_SLICE_BYTES = 1_024
const MAX_SLICE_BYTES = 64 * 1024

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })

class BandwidthLimiter {
  private limitKbps = 0
  private nextAvailableAt = 0

  setLimit(kbps: number | undefined): void {
    this.limitKbps = Number.isFinite(kbps) ? Math.max(0, Math.floor(kbps ?? 0)) : 0
    this.nextAvailableAt = 0
  }

  get kbps(): number {
    return this.limitKbps
  }

  get enabled(): boolean {
    return this.limitKbps > 0
  }

  get sliceSize(): number {
    if (!this.enabled) return MAX_SLICE_BYTES
    const perSlice = Math.floor((this.limitKbps * BYTES_PER_KB * SLICE_TARGET_MS) / 1000)
    return Math.min(MAX_SLICE_BYTES, Math.max(MIN_SLICE_BYTES, perSlice))
  }

  async wait(bytes: number): Promise<void> {
    if (!this.enabled || bytes <= 0) return
    const bytesPerSecond = this.limitKbps * BYTES_PER_KB
    const now = Date.now()
    const scheduledAt = Math.max(now, this.nextAvailableAt)
    this.nextAvailableAt = scheduledAt + (bytes / bytesPerSecond) * 1000
    const delay = scheduledAt - now
    if (delay > 0) await sleep(delay)
  }
}

const limiter = new BandwidthLimiter()

const configureBandwidthLimit = (kbps: number | undefined): void => {
  limiter.setLimit(kbps)
}

const getBandwidthLimitKbps = (): number => limiter.kbps
const isBandwidthLimited = (): boolean => limiter.enabled
const waitForBandwidth = (bytes: number): Promise<void> => limiter.wait(bytes)

const pushSlices = async (stream: Transform, buffer: Buffer, onBytes?: (bytes: number) => void): Promise<void> => {
  if (!limiter.enabled) {
    stream.push(buffer)
    onBytes?.(buffer.length)
    return
  }
  const size = limiter.sliceSize

  for (let offset = 0; offset < buffer.length; offset += size) {
    const slice = buffer.subarray(offset, Math.min(offset + size, buffer.length))
    await limiter.wait(slice.length)
    onBytes?.(slice.length)
    stream.push(slice)
  }
}

const createThrottledTransform = (onBytes?: (bytes: number) => void): Transform => {
  const stream = new Transform({
    transform: (chunk: Buffer | string, _encoding, callback) => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      void pushSlices(stream, buffer, onBytes).then(
        () => {
          callback()
        },
        (err: unknown) => {
          callback(err instanceof Error ? err : new Error(String(err)))
        },
      )
    },
  })
  return stream
}

const writeSlices = async (file: ReturnType<typeof createWriteStream>, buffer: Buffer, onBytes?: (bytes: number) => void): Promise<void> => {
  const size = limiter.sliceSize

  for (let offset = 0; offset < buffer.length; offset += size) {
    const slice = buffer.subarray(offset, Math.min(offset + size, buffer.length))
    await limiter.wait(slice.length)
    onBytes?.(slice.length)
    if (!file.write(slice)) await once(file, "drain")
  }
}

const createThrottledFileWriter = (targetPath: string, onBytes?: (bytes: number) => void): Writable => {
  const file = createWriteStream(targetPath)
  return new Writable({
    write: (chunk: Buffer | string, _encoding, callback) => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      void writeSlices(file, buffer, onBytes).then(
        () => {
          callback()
        },
        (err: unknown) => {
          callback(err instanceof Error ? err : new Error(String(err)))
        },
      )
    },
    final: (callback) => {
      file.end(() => {
        callback()
      })
    },
    destroy: (err, callback) => {
      file.destroy()
      callback(err)
    },
  })
}

export {
  configureBandwidthLimit,
  getBandwidthLimitKbps,
  isBandwidthLimited,
  waitForBandwidth,
  createThrottledTransform,
  createThrottledFileWriter,
}
