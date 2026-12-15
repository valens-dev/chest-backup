"use client"

import { useTranslation } from "react-i18next"
import { formatNumber, formatSize, cn } from "@/lib/utils"
import type { DiffSummaryProps } from "@/types/restore"
import * as styles from "./plan.styles"

const DiffSummary = ({ summary, label }: DiffSummaryProps) => {
  const { t } = useTranslation()

  return (
    <div className={styles.diffStrip}>
      <span className={styles.diffStripLabel}>{label}</span>
      <span className={cn(styles.diffChip, styles.diffChipNew)}>
        {formatNumber(summary.newCount)} {t("restore.diffNew")}
      </span>
      <span className={cn(styles.diffChip, styles.diffChipChanged)}>
        {formatNumber(summary.changedCount)} {t("restore.diffChanged")}
      </span>
      <span className={cn(styles.diffChip, styles.diffChipSame)}>
        {formatNumber(summary.sameCount)} {t("restore.diffSame")}
      </span>
      {summary.conflictCount > 0 && (
        <span className={cn(styles.diffChip, styles.diffChipConflict)}>
          {formatNumber(summary.conflictCount)} {t("restore.diffConflict")}
        </span>
      )}
      <span className={styles.diffBytes}>{formatSize(summary.totalBytes)}</span>
    </div>
  )
}

export { DiffSummary }
