"use client"

import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { FileSkeleton } from "./file-skeleton"
import { useRestorePage } from "./restore-page-context"
import { SnapshotFileBrowser } from "./snapshot-file-browser"
import * as styles from "./page.styles"
import * as planStyles from "./plan.styles"

const VolumePlan = () => {
  const { t } = useTranslation()
  const page = useRestorePage()
  const target = page.currentVolumeTarget
  const running = page.plan?.volume?.containerRunning

  if (page.targetsLoading) return <p className={styles.emptyText}>{t("common.loading")}</p>
  if (!target) return <p className={styles.emptyText}>{t("restore.noVolumeTargets")}</p>
  if (page.planLoading) return <FileSkeleton />

  return (
    <div className={styles.fileTreeWrap}>
      <div className={planStyles.volumePanel}>
        <div className={planStyles.volumeRow}>
          <span className={styles.confirmLabel}>{t("restore.volumeContainer")}</span>
          <span className={planStyles.monoValue}>{target.containerName}</span>
          <span className={cn(planStyles.stateChip, running ? planStyles.stateRunning : planStyles.stateStopped)}>
            {running ? t("restore.volumeRunning") : t("restore.volumeStopped")}
          </span>
        </div>
        <div className={planStyles.volumeRow}>
          <span className={styles.confirmLabel}>{t("restore.volumePath")}</span>
          <span className={planStyles.monoValue}>{target.volumePath}</span>
        </div>
      </div>
      <SnapshotFileBrowser />
    </div>
  )
}

export { VolumePlan }
