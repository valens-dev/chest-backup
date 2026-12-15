import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { RestoreStatus, type RestorePlanRequest } from "@chest-backup/shared"
import {
  fetchRestoreSnapshots,
  fetchRestoreSnapshotCount,
  fetchRestoreSnapshotFiles,
  fetchRestoreTargets,
  fetchRestorePlan,
  startRestore,
  cancelRestore,
  fetchRestoreJob,
  fetchActiveRestore,
} from "@/lib/api/restores"

const useRestoreSnapshots = (destinationId: string | null) =>
  useQuery({
    queryKey: ["restore-snapshots", destinationId],
    queryFn: () => fetchRestoreSnapshots(destinationId ?? ""),
    enabled: !!destinationId,
  })

const useRestoreSnapshotCount = (destinationId: string | null, periodKey: string | null) =>
  useQuery({
    queryKey: ["restore-snapshot-count", destinationId, periodKey],
    queryFn: () => fetchRestoreSnapshotCount(destinationId ?? "", periodKey ?? ""),
    enabled: !!destinationId && !!periodKey,
  })

const useRestoreSnapshotFiles = (destinationId: string | null, periodKey: string | null) =>
  useQuery({
    queryKey: ["restore-snapshot-files", destinationId, periodKey],
    queryFn: () => fetchRestoreSnapshotFiles(destinationId ?? "", periodKey ?? ""),
    enabled: !!destinationId && !!periodKey,
  })

const useRestoreTargets = (destinationId: string | null, periodKey: string | null) =>
  useQuery({
    queryKey: ["restore-targets", destinationId, periodKey],
    queryFn: () => fetchRestoreTargets(destinationId ?? "", periodKey ?? ""),
    enabled: !!destinationId && !!periodKey,
  })

const useRestorePlan = (request: RestorePlanRequest, enabled: boolean) =>
  useQuery({
    queryKey: ["restore-plan", request],
    queryFn: () => fetchRestorePlan(request),
    enabled,
    staleTime: 5_000,
    placeholderData: keepPreviousData,
  })

const useStartRestore = () => {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: startRestore,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["restore-active"] })
    },
  })
}

const useCancelRestore = () => {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: cancelRestore,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["restore-active"] })
    },
  })
}

const useRestoreJob = (id: string | null) =>
  useQuery({
    queryKey: ["restore-job", id],
    queryFn: () => fetchRestoreJob(id ?? ""),
    enabled: !!id,
    refetchInterval: (query) => {
      const job = query.state.data
      return job && job.status === RestoreStatus.Running ? 1_000 : false
    },
  })

const useActiveRestore = () =>
  useQuery({
    queryKey: ["restore-active"],
    queryFn: fetchActiveRestore,
    refetchInterval: (query) => {
      const job = query.state.data
      return job && job.status === RestoreStatus.Running ? 1_000 : false
    },
  })

export {
  useRestoreSnapshots,
  useRestoreSnapshotCount,
  useRestoreSnapshotFiles,
  useRestoreTargets,
  useRestorePlan,
  useStartRestore,
  useCancelRestore,
  useRestoreJob,
  useActiveRestore,
}
