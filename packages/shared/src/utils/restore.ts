import { RestoreDiffStatus } from "../types/enums"
import type { RestoreDiffFile, RestoreDiffSummary } from "../types/restore"

const emptyRestoreDiffSummary = (): RestoreDiffSummary => ({
  total: 0,
  newCount: 0,
  changedCount: 0,
  sameCount: 0,
  conflictCount: 0,
  totalBytes: 0,
  changedBytes: 0,
})

const addDiffToSummary = (summary: RestoreDiffSummary, file: RestoreDiffFile): RestoreDiffSummary => {
  summary.total += 1
  summary.totalBytes += file.size
  if (file.status === RestoreDiffStatus.New) {
    summary.newCount += 1
    summary.changedBytes += file.size
  }
  if (file.status === RestoreDiffStatus.Changed) {
    summary.changedCount += 1
    summary.changedBytes += file.size
  }
  if (file.status === RestoreDiffStatus.Same) summary.sameCount += 1
  if (file.status === RestoreDiffStatus.Conflict) summary.conflictCount += 1
  return summary
}

const summarizeRestoreDiff = (files: RestoreDiffFile[]): RestoreDiffSummary => files.reduce(addDiffToSummary, emptyRestoreDiffSummary())

export { emptyRestoreDiffSummary, summarizeRestoreDiff }
