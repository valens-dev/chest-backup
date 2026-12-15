import type { RestoreResult, RestoreSnapshotFile } from "@chest-backup/shared"
import type { VolumeRestoreArgs } from "../types/restore"
import { startContainers, stopContainers } from "../docker/manager"
import { logger } from "../utils/logger"
import { diffFiles, volumeFiles } from "./diff"
import { restoreSnapshot } from "./restore"
import { VOLUME_BACKUP_DIR, backupExistingFiles } from "./safety"

const selectVolumeFiles = (files: RestoreSnapshotFile[], selected: string[] | undefined): RestoreSnapshotFile[] => {
  if (!selected?.length) return files
  const wanted = new Set(selected)
  return files.filter((file) => wanted.has(file.path))
}

const restartContainer = async (container: string): Promise<string | null> => {
  try {
    await startContainers([container])
    return null
  } catch (err) {
    logger.error({ err, container }, "failed to restart container after volume restore")
    return err instanceof Error ? err.message : String(err)
  }
}

const restoreVolume = async (args: VolumeRestoreArgs): Promise<RestoreResult> => {
  const container = args.source.containerName ?? ""
  const available = volumeFiles(args.files, args.source.volumePath ?? "")
  const selected = selectVolumeFiles(available, args.selected)
  if (!selected.length) throw new Error("No files from this volume were found in the snapshot")

  if (args.safetyBackup && !args.dryRun) {
    const copied = backupExistingFiles(diffFiles(selected, "/"), args.safetyDir, VOLUME_BACKUP_DIR)
    logger.info({ copied, container, safetyDir: args.safetyDir }, "pre-restore volume backup created")
  }

  if (!args.dryRun) await stopContainers([container])

  let result: RestoreResult | null = null
  let failure: unknown = null
  try {
    result = await restoreSnapshot(
      args.dest,
      args.periodKey,
      { files: selected.map((file) => file.path), targetRoot: "/", overwrite: args.overwrite, dryRun: args.dryRun },
      args.controller,
      args.onProgress,
    )
  } catch (err) {
    failure = err
    logger.error({ err, container }, "volume restore failed")
  }

  let restartError: string | null = null
  if (!args.dryRun) restartError = await restartContainer(container)

  if (failure) throw failure instanceof Error ? failure : new Error("Volume restore failed")
  if (restartError) throw new Error(`Volume restored but the container failed to restart: ${restartError}`)
  if (!result) throw new Error("Volume restore did not produce a result")
  return result
}

export { restoreVolume }
