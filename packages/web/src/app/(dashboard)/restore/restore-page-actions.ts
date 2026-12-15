import type { RestoreDatabaseTarget, RestoreRequest, RestoreVolumeTarget } from "@chest-backup/shared"
import { RestoreMode, isDatabaseName } from "@chest-backup/shared"
import type { RestoreRequestInput } from "@/types/restore-page"

const isDatabaseNameValid = (database?: string): boolean => !database || isDatabaseName(database)

const resolveConfirmTarget = (
  mode: RestoreMode,
  targetRoot: string,
  database: string,
  databaseTarget?: RestoreDatabaseTarget,
  volumeTarget?: RestoreVolumeTarget,
): string => {
  if (mode === RestoreMode.Files) return targetRoot.trim() || "/"
  if (mode === RestoreMode.Database) return database.trim() || databaseTarget?.database || databaseTarget?.path || ""
  return volumeTarget?.volumePath ?? ""
}

const buildRestoreRequest = (input: RestoreRequestInput): RestoreRequest => ({
  destinationId: input.destId,
  periodKey: input.periodKey,
  mode: input.mode,
  ...(input.mode === RestoreMode.Files ? { files: [...input.selected], targetRoot: input.targetRoot.trim() || "/" } : {}),
  ...(input.mode === RestoreMode.Volume
    ? { sourceId: input.sourceId ?? "", ...(input.selected.size > 0 ? { files: [...input.selected] } : {}) }
    : {}),
  ...(input.mode === RestoreMode.Database
    ? {
        sourceId: input.sourceId ?? "",
        ...(input.currentDbTarget?.database && input.database.trim() ? { database: input.database.trim() } : {}),
      }
    : {}),
  overwrite: input.overwrite,
  dryRun: input.dryRun,
  safetyBackup: input.safetyBackup,
})

export { isDatabaseNameValid, resolveConfirmTarget, buildRestoreRequest }
