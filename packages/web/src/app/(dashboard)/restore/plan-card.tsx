"use client"

import { useTranslation } from "react-i18next"
import { RestoreMode } from "@chest-backup/shared"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DatabasePlan } from "./database-plan"
import { FilesPlan } from "./files-plan"
import { useRestorePage } from "./restore-page-context"
import { VolumePlan } from "./volume-plan"
import * as styles from "./page.styles"

const PlanCard = () => {
  const { t } = useTranslation()
  const page = useRestorePage()
  const title = page.mode === RestoreMode.Database ? t("restore.modeDatabase") : page.mode === RestoreMode.Volume ? t("restore.modeVolume") : t("restore.files")

  return (
    <Card>
      <CardHeader>
        <CardTitle className={styles.cardTitle}>{title}</CardTitle>
      </CardHeader>
      <CardContent className={styles.cardContent}>
        {page.mode === RestoreMode.Database ? <DatabasePlan /> : page.mode === RestoreMode.Volume ? <VolumePlan /> : <FilesPlan />}
      </CardContent>
    </Card>
  )
}

export { PlanCard }
