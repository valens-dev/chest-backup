import { useEffect } from "react"
import { useSearchParams } from "react-router-dom"
import { RestoreMode } from "@chest-backup/shared"
import type { RestoreEffectsInput } from "@/types/restore-page"

const useRestoreEffects = (input: RestoreEffectsInput): void => {
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const dest = searchParams.get("destinationId")
    if (dest && input.destinations?.some((item) => item.id === dest)) input.setDestId(dest)
  }, [searchParams, input.destinations, input.setDestId])

  useEffect(() => {
    const period = searchParams.get("periodKey")
    if (period) input.setPeriodKey(period)
  }, [searchParams, input.setPeriodKey])

  useEffect(() => {
    if (input.mode === RestoreMode.Files) return
    const available = input.mode === RestoreMode.Database ? input.dbTargets : input.volumeTargets
    if (!available.some((target) => target.sourceId === input.sourceId)) input.setSourceId(available[0]?.sourceId ?? null)
  }, [input.mode, input.dbTargets, input.volumeTargets, input.sourceId, input.setSourceId])

  useEffect(() => {
    if (input.mode === RestoreMode.Database) input.setDatabase(input.currentDbTarget?.database ?? "")
  }, [input.mode, input.currentDbTarget?.sourceId, input.currentDbTarget?.database, input.setDatabase])

  useEffect(() => {
    if (input.mode === RestoreMode.Database && input.targets && !input.dbTargets.length) input.setMode(RestoreMode.Files)
    if (input.mode === RestoreMode.Volume && input.targets && !input.volumeTargets.length) input.setMode(RestoreMode.Files)
  }, [input.mode, input.targets, input.dbTargets.length, input.volumeTargets.length, input.setMode])
}

export { useRestoreEffects }
