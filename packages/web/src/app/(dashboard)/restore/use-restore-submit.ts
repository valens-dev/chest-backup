import { useStartRestore, useCancelRestore } from "@/hooks/queries/restores"
import type { RestoreSubmitInput } from "@/types/restore-page"
import { buildRestoreRequest } from "./restore-page-actions"

const useRestoreSubmit = (input: RestoreSubmitInput) => {
  const startRestore = useStartRestore()
  const cancelRestore = useCancelRestore()

  const restore = (): void => {
    const destId = input.destId
    const periodKey = input.periodKey
    if (!destId || !periodKey) return
    startRestore.mutate(buildRestoreRequest({ ...input, destId, periodKey }))
  }

  const cancel = (jobId: string): void => {
    cancelRestore.mutate(jobId)
  }

  return { restore, cancel, startPending: startRestore.isPending, cancelPending: cancelRestore.isPending }
}

export { useRestoreSubmit }
