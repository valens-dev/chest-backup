"use client"

import { useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { RestoreMode, RestoreStatus, type RestorePlanRequest } from "@chest-backup/shared"
import { useDestinations } from "@/hooks/queries/destinations"
import {
  useRestoreSnapshots,
  useRestoreSnapshotCount,
  useRestoreSnapshotFiles,
  useRestoreTargets,
  useRestorePlan,
  useActiveRestore,
} from "@/hooks/queries/restores"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import type { FileTreeContextValue } from "@/types/file-tree"
import type { RestoreModeMap, RestorePageContextValue } from "@/types/restore-page"
import { createRestorePageModel } from "./restore-page-model"
import { useRestoreEffects } from "./use-restore-effects"
import { useRestoreSelection } from "./use-restore-selection"
import { useRestoreSubmit } from "./use-restore-submit"
const modeByValue: RestoreModeMap = { [RestoreMode.Files]: RestoreMode.Files, [RestoreMode.Database]: RestoreMode.Database, [RestoreMode.Volume]: RestoreMode.Volume }
const useRestorePageState = (): RestorePageContextValue => {
  const [searchParams] = useSearchParams()
  const [destId, setDestId] = useState<string | null>(searchParams.get("destinationId"))
  const [periodKey, setPeriodKey] = useState<string | null>(searchParams.get("periodKey"))
  const [mode, setMode] = useState<RestoreMode>(RestoreMode.Files)
  const [sourceId, setSourceId] = useState<string | null>(null)
  const [database, setDatabase] = useState("")
  const [targetRoot, setTargetRoot] = useState("/")
  const [debouncedDatabase, flushDebouncedDatabase] = useDebouncedValue(database, 400)
  const [debouncedTarget] = useDebouncedValue(targetRoot, 400)
  const [overwrite, setOverwrite] = useState(true)
  const [dryRun, setDryRun] = useState(false)
  const [safetyBackup, setSafetyBackup] = useState(true)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const selection = useRestoreSelection(`${periodKey ?? ""}:${mode}:${sourceId ?? ""}`)
  const { data: destinations, isLoading: destLoading } = useDestinations()
  const { data: snapshots, isLoading: snapLoading } = useRestoreSnapshots(destId)
  const { data: snapshotCount } = useRestoreSnapshotCount(destId, periodKey)
  const { data: files, isLoading: filesLoading } = useRestoreSnapshotFiles(destId, periodKey)
  const { data: targets, isLoading: targetsLoading } = useRestoreTargets(destId, periodKey)
  const dbTargets = useMemo(() => targets?.databases ?? [], [targets])
  const volumeTargets = useMemo(() => targets?.volumes ?? [], [targets])
  const currentDbTarget = dbTargets.find((target) => target.sourceId === sourceId)
  const currentVolumeTarget = volumeTargets.find((target) => target.sourceId === sourceId)
  const planRequest: RestorePlanRequest = {
    destinationId: destId ?? "",
    periodKey: periodKey ?? "",
    mode,
    ...(mode === RestoreMode.Files ? { targetRoot: debouncedTarget } : {}),
    ...(mode !== RestoreMode.Files && sourceId ? { sourceId } : {}),
    ...(mode === RestoreMode.Database && debouncedDatabase.trim() ? { database: debouncedDatabase.trim() } : {}),
  }
  const planEnabled = !!destId && !!periodKey && (mode === RestoreMode.Files || !!sourceId)
  const { data: plan, isFetching: planLoading, error: planError } = useRestorePlan(planRequest, planEnabled)
  const { data: activeJob } = useActiveRestore()
  const submit = useRestoreSubmit({
    destId,
    periodKey,
    mode,
    sourceId,
    database,
    targetRoot,
    selected: selection.selected,
    ...(currentDbTarget ? { currentDbTarget } : {}),
    overwrite,
    dryRun,
    safetyBackup,
  })
  useRestoreEffects({
    destinations,
    dbTargets,
    volumeTargets,
    ...(currentDbTarget ? { currentDbTarget } : {}),
    mode,
    sourceId,
    ...(targets ? { targets } : {}),
    setDestId,
    setPeriodKey,
    setSourceId,
    setDatabase,
    setMode,
  })
  const model = createRestorePageModel({
    mode,
    ...(files ? { files } : {}),
    ...(plan ? { plan } : {}),
    selected: selection.selected,
    targetRoot,
    database,
    ...(currentDbTarget ? { currentDbTarget } : {}),
    ...(currentVolumeTarget ? { currentVolumeTarget } : {}),
    activeJob,
    startPending: submit.startPending,
    hasScope: !!destId && !!periodKey,
  })
  const fileTreeValue: FileTreeContextValue = {
    files: model.treeFiles,
    needle: selection.search.trim().toLowerCase(),
    selected: selection.selected,
    diff: model.diffByPath,
    expandedDirs: selection.expandedDirs,
    onToggleExpand: selection.toggleExpand,
    onTogglePath: selection.toggleOne,
    onToggleMany: selection.toggleMany,
  }
  const onConfirmRestore = (): void => {
    submit.restore()
    setConfirmOpen(false)
  }
  const onConfirmCancel = (): void => {
    if (!activeJob) return
    submit.cancel(activeJob.id)
    setCancelOpen(false)
  }
  return {
    destinations,
    destLoading,
    snapshots,
    snapLoading,
    snapshotCount,
    files,
    filesLoading,
    targets,
    targetsLoading,
    plan,
    planLoading,
    planError,
    activeJob,
    dbTargets,
    volumeTargets,
    currentDbTarget,
    currentVolumeTarget,
    dest: destinations?.find((item) => item.id === destId),
    snapshot: snapshots?.find((item) => item.key === periodKey),
    mode,
    destId,
    periodKey,
    sourceId,
    database,
    targetRoot,
    overwrite,
    dryRun,
    safetyBackup,
    search: selection.search,
    selected: selection.selected,
    expandedDirs: selection.expandedDirs,
    ...model,
    startPending: submit.startPending,
    cancelPending: submit.cancelPending,
    confirmOpen,
    cancelOpen,
    fileTreeValue,
    onDestChange: (value: string) => {
      setDestId(value || null)
      setPeriodKey(null)
      setSourceId(null)
    },
    onPeriodChange: setPeriodKey,
    onModeChange: (value: string) => {
      const nextMode = modeByValue[value]
      if (nextMode) setMode(nextMode)
    },
    onSourceChange: (value: string) => {
      setSourceId(value || null)
      if (mode !== RestoreMode.Database) return
      const nextDatabase = dbTargets.find((target) => target.sourceId === value)?.database ?? ""
      setDatabase(nextDatabase)
      flushDebouncedDatabase(nextDatabase)
    },
    onDatabaseChange: setDatabase,
    onTargetRootChange: setTargetRoot,
    onOverwriteChange: setOverwrite,
    onDryRunChange: setDryRun,
    onSafetyBackupChange: setSafetyBackup,
    onSearchChange: selection.setSearch,
    onTogglePath: selection.toggleOne,
    onToggleMany: selection.toggleMany,
    onToggleExpand: selection.toggleExpand,
    onOpenConfirm: () => {
      if (model.canRestore) setConfirmOpen(true)
    },
    onCloseConfirm: () => {
      setConfirmOpen(false)
    },
    onConfirmRestore,
    onOpenCancel: () => {
      if (activeJob?.status === RestoreStatus.Running) setCancelOpen(true)
    },
    onCloseCancel: () => {
      setCancelOpen(false)
    },
    onConfirmCancel,
  }
}

export { useRestorePageState }
