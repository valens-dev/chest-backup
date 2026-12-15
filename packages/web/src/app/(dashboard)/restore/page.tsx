"use client"

import { useTranslation } from "react-i18next"
import { FolderOpen } from "lucide-react"
import { Header } from "@/components/layout/header"
import { Card, CardContent } from "@/components/ui/card"
import { JobPanel } from "./job-panel"
import { OptionsCard } from "./options-card"
import { PlanCard } from "./plan-card"
import { RestoreDialogs } from "./restore-dialogs"
import { RestorePageContext } from "./restore-page-context"
import { SnapshotCard } from "./snapshot-card"
import { useRestorePageState } from "./use-restore-page-state"
import * as styles from "./page.styles"

const RestorePage = () => {
  const { t } = useTranslation()
  const page = useRestorePageState()
  const showEmptyState = !page.destinations?.length && !page.destLoading

  return (
    <RestorePageContext.Provider value={page}>
      <div className={styles.page}>
        <Header title={t("restore.title")} subtitle={t("restore.subtitle")} />
        {page.activeJob && <JobPanel job={page.activeJob} />}
        <div className={styles.grid}>
          <SnapshotCard />
          <PlanCard />
          <OptionsCard />
        </div>
        {showEmptyState && (
          <Card>
            <CardContent className={styles.emptyState}>
              <FolderOpen className={styles.emptyIcon} />
              {t("restore.noDestinations")}
            </CardContent>
          </Card>
        )}
        <RestoreDialogs />
      </div>
    </RestorePageContext.Provider>
  )
}

export default RestorePage
