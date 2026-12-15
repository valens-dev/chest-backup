import { RestoreMode, RestoreStatus, summarizeRestoreDiff, type RestoreSnapshotFile } from "@chest-backup/shared"
import type { DiffByPath } from "@/types/restore"
import type { RestorePageModel, RestorePageModelInput } from "@/types/restore-page"
import { isDatabaseNameValid, resolveConfirmTarget } from "./restore-page-actions"

const treeFilesFor = (input: RestorePageModelInput): RestoreSnapshotFile[] => {
  if (input.mode !== RestoreMode.Volume) return input.files ?? []
  return (input.plan?.files ?? []).map((file) => ({ path: file.path, size: file.size }))
}

const diffByPathFor = (input: RestorePageModelInput): DiffByPath =>
  Object.fromEntries((input.plan?.files ?? []).map((file) => [file.path, file]))

const modeIsReady = (input: RestorePageModelInput): boolean => {
  if (input.mode === RestoreMode.Files) return input.selected.size > 0
  if (input.mode === RestoreMode.Database) return !!input.currentDbTarget && isDatabaseNameValid(input.database)
  return !!input.currentVolumeTarget
}

const createRestorePageModel = (input: RestorePageModelInput): RestorePageModel => {
  const selectedCount = input.selected.size
  const isBusy = input.activeJob?.status === RestoreStatus.Running
  const target = input.targetRoot.trim() || "/"
  const displaySummary =
    selectedCount > 0 ? summarizeRestoreDiff((input.plan?.files ?? []).filter((file) => input.selected.has(file.path))) : input.plan?.summary

  return {
    treeFiles: treeFilesFor(input),
    diffByPath: diffByPathFor(input),
    displaySummary,
    selectedCount,
    isBusy,
    canRestore: input.hasScope && modeIsReady(input) && !input.startPending && !isBusy,
    target,
    confirmTarget: resolveConfirmTarget(input.mode, input.targetRoot, input.database, input.currentDbTarget, input.currentVolumeTarget),
  }
}

export { createRestorePageModel }
