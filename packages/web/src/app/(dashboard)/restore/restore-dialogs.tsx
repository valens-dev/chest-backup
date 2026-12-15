"use client"

import { useTranslation } from "react-i18next"
import { HardDrive, Network } from "lucide-react"
import { DestinationType, RestoreMode } from "@chest-backup/shared"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { destLabel, formatNumber } from "@/lib/utils"
import { useRestorePage } from "./restore-page-context"
import * as styles from "./page.styles"

const RestoreDialogs = () => {
  const { t } = useTranslation()
  const page = useRestorePage()
  const targetLabel = page.mode === RestoreMode.Database ? t("restore.modeDatabase") : page.mode === RestoreMode.Volume ? t("restore.volumePath") : t("restore.confirmTarget")
  const description =
    page.mode === RestoreMode.Database
      ? t("restore.confirmDatabase", { snapshot: page.periodKey ?? "", target: page.confirmTarget })
      : page.mode === RestoreMode.Volume
        ? t("restore.confirmVolume", {
            count: formatNumber(page.selectedCount > 0 ? page.selectedCount : (page.currentVolumeTarget?.fileCount ?? 0)),
            target: page.confirmTarget,
          })
        : t("restore.confirmQuestion", { count: formatNumber(page.selectedCount), snapshot: page.periodKey ?? "", target: page.target })

  return (
    <>
      <ConfirmDialog
        open={page.confirmOpen}
        title={t("restore.confirmTitle")}
        description={description}
        confirmLabel={page.dryRun ? t("restore.preview") : t("restore.restore")}
        cancelLabel={t("common.cancel")}
        onConfirm={page.onConfirmRestore}
        onCancel={page.onCloseConfirm}
      >
        <div className={styles.confirmRow}>
          <span className={styles.confirmLabel}>{t("restore.confirmDestination")}</span>
          <span className={styles.confirmValue}>
            {page.dest && (page.dest.type === DestinationType.Local ? <HardDrive className={styles.iconXs} /> : <Network className={styles.iconXs} />)}
            {page.dest ? destLabel(page.dest) : "—"}
          </span>
        </div>
        <div className={styles.confirmRow}>
          <span className={styles.confirmLabel}>{targetLabel}</span>
          <span className={styles.confirmValueMono}>{page.confirmTarget}</span>
        </div>
        <div className={styles.confirmRow}>
          <span className={styles.confirmLabel}>{t("restore.safetyBackup")}</span>
          <span className={styles.confirmValue}>{page.safetyBackup && !page.dryRun ? t("restore.confirmSafety") : t("restore.confirmNoSafety")}</span>
        </div>
        {page.dryRun ? (
          <p className={styles.confirmNote}>{t("restore.confirmDryRun")}</p>
        ) : page.mode !== RestoreMode.Database && page.overwrite ? (
          <p className={styles.confirmNote}>{t("restore.confirmOverwrite")}</p>
        ) : null}
        {page.mode === RestoreMode.Database && !page.dryRun && <p className={styles.confirmNote}>{t("restore.databaseWarning")}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={page.cancelOpen}
        title={t("restore.cancelTitle")}
        description={t("restore.cancelQuestion", { snapshot: page.activeJob?.periodKey ?? "", target: page.activeJob?.targetRoot ?? "" })}
        confirmLabel={t("restore.cancelConfirm")}
        cancelLabel={t("common.cancel")}
        onConfirm={page.onConfirmCancel}
        onCancel={page.onCloseCancel}
      />
    </>
  )
}

export { RestoreDialogs }
