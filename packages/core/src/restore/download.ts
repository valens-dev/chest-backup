import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DestinationType, RestoreFileStatus, type RestoreResult } from "@chest-backup/shared"
import type { Destination } from "../types/config"
import type { DownloadedFile, PreparedSnapshotFile, RestoreProgressCallback } from "../types/restore"
import { normalizeBase } from "../utils/mirror"
import { restoreSnapshot } from "./restore"
import { targetPathFor } from "./transfer"

const downloadSnapshotFile = async (
  dest: Destination,
  periodKey: string,
  filePath: string,
  targetRoot: string,
  controller: AbortController,
  onProgress?: RestoreProgressCallback,
): Promise<DownloadedFile> => {
  const result: RestoreResult = await restoreSnapshot(dest, periodKey, { files: [filePath], targetRoot, overwrite: true }, controller, onProgress)
  const file = result.files.find((item) => item.path === filePath)
  if (!result.success || file?.status !== RestoreFileStatus.Restored) {
    throw new Error(result.errors[0] ?? `Failed to download ${filePath} from the snapshot`)
  }
  return { target: file.target, size: file.size }
}

const prepareSnapshotFile = async (
  dest: Destination,
  periodKey: string,
  filePath: string,
  controller: AbortController,
): Promise<PreparedSnapshotFile> => {
  if (dest.type === DestinationType.Local) {
    return { path: targetPathFor(join(normalizeBase(dest.path), periodKey), filePath), tempDir: null }
  }
  const tempDir = mkdtempSync(join(tmpdir(), "chest-restore-"))
  try {
    const downloaded = await downloadSnapshotFile(dest, periodKey, filePath, tempDir, controller)
    return { path: downloaded.target, tempDir }
  } catch (err) {
    rmSync(tempDir, { recursive: true, force: true })
    throw err
  }
}

const cleanupPreparedFile = (file: PreparedSnapshotFile): void => {
  if (file.tempDir) rmSync(file.tempDir, { recursive: true, force: true })
}

export { downloadSnapshotFile, prepareSnapshotFile, cleanupPreparedFile }
