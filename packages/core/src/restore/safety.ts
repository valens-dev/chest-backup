import { copyFileSync, mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { RestoreDiffStatus, type RestoreDiffFile } from "@chest-backup/shared"
import { defaultDataDir } from "../utils/platform"
import { isSafeRelative } from "./transfer"

const FILES_BACKUP_DIR = "files"
const VOLUME_BACKUP_DIR = "volume"

const safetyRoot = (): string => defaultDataDir()

const safetyDirFor = (jobId: string): string => join(safetyRoot(), "restore-backups", jobId)

const backupOne = (file: RestoreDiffFile, safetyDir: string, subdir: string): number => {
  if (file.status === RestoreDiffStatus.New || file.currentSize === null || !isSafeRelative(file.path)) return 0
  const target = join(safetyDir, subdir, ...file.path.split("/"))
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(file.target, target)
  return 1
}

const backupExistingFiles = (files: RestoreDiffFile[], safetyDir: string, subdir: string): number =>
  files.reduce((count, file) => count + backupOne(file, safetyDir, subdir), 0)

export { FILES_BACKUP_DIR, VOLUME_BACKUP_DIR, safetyRoot, safetyDirFor, backupExistingFiles }
