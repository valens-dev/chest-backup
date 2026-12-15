"use client"

import { useTranslation } from "react-i18next"
import { Clock, RotateCcw, ShieldCheck, XCircle } from "lucide-react"
import { RestoreMode } from "@chest-backup/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { formatNumber } from "@/lib/utils"
import { useRestorePage } from "./restore-page-context"
import * as styles from "./page.styles"
import * as planStyles from "./plan.styles"

const OptionsCard = () => {
  const { t } = useTranslation()
  const page = useRestorePage()
  const countSuffix = page.mode !== RestoreMode.Database && page.selectedCount > 0 ? ` (${formatNumber(page.selectedCount)})` : ""

  return (
    <Card>
      <CardHeader>
        <CardTitle className={styles.cardTitle}>{t("restore.options")}</CardTitle>
      </CardHeader>
      <CardContent className={styles.cardContent}>
        {page.mode === RestoreMode.Files ? (
          <div>
            <Label htmlFor="restore-target" className={styles.label}>
              {t("restore.targetRoot")}
            </Label>
            <Input
              id="restore-target"
              value={page.targetRoot}
              onChange={(e) => {
                page.onTargetRootChange(e.target.value)
              }}
              placeholder="/"
              disabled={page.isBusy}
            />
            <p className={styles.fieldHint}>{t("restore.targetHint")}</p>
          </div>
        ) : (
          <div>
            <p className={styles.sectionTitle}>{t("restore.target")}</p>
            <p className={planStyles.monoValue}>{page.confirmTarget || "—"}</p>
            <p className={styles.fieldHint}>{t("restore.targetLocked")}</p>
          </div>
        )}

        {page.mode !== RestoreMode.Database && (
          <div className={styles.switchRow}>
            <div>
              <p className={styles.sectionTitle}>{t("restore.overwrite")}</p>
              <p className={styles.hint}>{t("restore.overwriteHint")}</p>
            </div>
            <Switch checked={page.overwrite} onCheckedChange={page.onOverwriteChange} />
          </div>
        )}

        <div className={styles.switchRow}>
          <div className={planStyles.safetyRow}>
            <ShieldCheck className={planStyles.safetyIcon} />
            <div>
              <p className={styles.sectionTitle}>{t("restore.safetyBackup")}</p>
              <p className={styles.hint}>{t("restore.safetyBackupHint")}</p>
            </div>
          </div>
          <Switch checked={page.safetyBackup} onCheckedChange={page.onSafetyBackupChange} />
        </div>

        <div className={styles.switchRow}>
          <div>
            <p className={styles.sectionTitle}>{t("restore.dryRun")}</p>
            <p className={styles.hint}>{t("restore.dryRunHint")}</p>
          </div>
          <Switch checked={page.dryRun} onCheckedChange={page.onDryRunChange} />
        </div>

        <Button onClick={page.onOpenConfirm} disabled={!page.canRestore} className={styles.restoreButton}>
          <RotateCcw className={styles.iconSm} />
          {page.dryRun ? t("restore.preview") : t("restore.restore")}
          {countSuffix}
        </Button>

        {page.isBusy && (
          <div className={styles.busyRow}>
            <p className={styles.busyHint}>
              <Clock className={styles.busyIcon} /> {t("restore.busy")}
            </p>
            <Button variant="destructive" size="sm" onClick={page.onOpenCancel} disabled={page.cancelPending}>
              <XCircle className={styles.iconSm} />
              {t("restore.cancel")}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { OptionsCard }
