"use client"

import { useTranslation } from "react-i18next"
import { ArrowRight } from "lucide-react"
import { RestoreDiffStatus } from "@chest-backup/shared"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { cn, formatNumber, formatSize } from "@/lib/utils"
import { DatabaseTableDiffList } from "./database-table-diff"
import { useRestorePage } from "./restore-page-context"
import * as styles from "./page.styles"
import * as planStyles from "./plan.styles"

const statusClass: Record<RestoreDiffStatus, string> = {
  [RestoreDiffStatus.New]: planStyles.diffChipNew,
  [RestoreDiffStatus.Changed]: planStyles.diffChipChanged,
  [RestoreDiffStatus.Same]: planStyles.diffChipSame,
  [RestoreDiffStatus.Conflict]: planStyles.diffChipConflict,
}

const statusLabelKey: Record<RestoreDiffStatus, string> = {
  [RestoreDiffStatus.New]: "restore.databaseStatusNew",
  [RestoreDiffStatus.Changed]: "restore.databaseStatusChanged",
  [RestoreDiffStatus.Same]: "restore.databaseStatusSame",
  [RestoreDiffStatus.Conflict]: "restore.databaseStatusConflict",
}

const CompareBoxSkeleton = () => (
  <div className={planStyles.compareBox}>
    <Skeleton className={planStyles.compareSkeletonLabel} />
    <Skeleton className={planStyles.compareSkeletonValue} />
    <Skeleton className={planStyles.compareSkeletonMeta} />
    <Skeleton className={planStyles.compareSkeletonHint} />
  </div>
)

const DatabasePlanSkeleton = () => (
  <div className={planStyles.databasePanel}>
    <div className={planStyles.compareGrid}>
      <CompareBoxSkeleton />
      <Skeleton className={planStyles.compareSkeletonArrow} />
      <CompareBoxSkeleton />
    </div>
    <Skeleton className={planStyles.planSkeletonStatus} />
    <Skeleton className={planStyles.planSkeletonTable} />
    <div className={planStyles.planSkeletonField}>
      <Skeleton className={planStyles.planSkeletonFieldLabel} />
      <Skeleton className={planStyles.planSkeletonInput} />
      <Skeleton className={planStyles.planSkeletonHint} />
    </div>
    <Skeleton className={planStyles.planSkeletonHint} />
  </div>
)

const DatabasePlan = () => {
  const { t } = useTranslation()
  const page = useRestorePage()
  const target = page.currentDbTarget
  if (page.targetsLoading) return <p className={styles.emptyText}>{t("common.loading")}</p>
  if (!target) return <p className={styles.emptyText}>{t("restore.noDatabaseTargets")}</p>

  const dbPlan = page.plan?.database
  const planMatchesTarget = dbPlan?.target.sourceId === target.sourceId
  if (page.planLoading && !planMatchesTarget) return <DatabasePlanSkeleton />

  const dumpSize = formatSize(target.dumpSize)
  const currentExists = dbPlan?.currentExists === true
  const currentSize = currentExists ? formatSize(dbPlan.currentSize ?? 0) : t("restore.databaseMissing")
  const snapshotMeta =
    dbPlan?.snapshotTableCount === null || dbPlan?.snapshotTableCount === undefined
      ? null
      : t("restore.databaseMeta", { tables: formatNumber(dbPlan.snapshotTableCount), rows: formatNumber(dbPlan.snapshotRowCount ?? 0) })
  const currentMeta =
    dbPlan?.currentTableCount === null || dbPlan?.currentTableCount === undefined
      ? null
      : t("restore.databaseMeta", { tables: formatNumber(dbPlan.currentTableCount), rows: formatNumber(dbPlan.currentRowCount ?? 0) })
  const snapshotValue = snapshotMeta ?? dumpSize
  const currentValue = currentExists ? (currentMeta ?? currentSize) : currentSize
  const snapshotDetail = snapshotMeta ? t("restore.databaseDumpSize", { size: dumpSize }) : null
  const currentDetail = currentMeta && currentExists ? t("restore.databaseStoredSize", { size: currentSize }) : null
  const statusLabel = dbPlan?.status ? t(statusLabelKey[dbPlan.status]) : null
  const statusClassName = dbPlan?.status ? cn(planStyles.diffChip, statusClass[dbPlan.status]) : null

  return (
    <div className={planStyles.databasePanel}>
      <div className={planStyles.compareGrid}>
        <div className={planStyles.compareBox}>
          <p className={planStyles.compareLabel}>{t("restore.databaseSnapshot")}</p>
          <p className={planStyles.compareValue}>{snapshotValue}</p>
          {snapshotDetail && <p className={planStyles.compareMeta}>{snapshotDetail}</p>}
          <p className={planStyles.monoHint}>{target.dumpPath}</p>
        </div>
        <ArrowRight className={planStyles.compareArrow} />
        {page.planLoading ? (
          <CompareBoxSkeleton />
        ) : (
          <div className={planStyles.compareBox}>
            <p className={planStyles.compareLabel}>{t("restore.databaseCurrent")}</p>
            <p className={planStyles.compareValue}>{currentValue}</p>
            {currentDetail && <p className={planStyles.compareMeta}>{currentDetail}</p>}
            <p className={planStyles.monoHint}>{dbPlan?.database ?? target.database ?? target.path}</p>
          </div>
        )}
      </div>

      {statusLabel && statusClassName && (
        <div className={planStyles.databaseStatus}>
          <span className={planStyles.compareLabel}>{t("restore.databaseComparison")}</span>
          <span className={statusClassName}>{statusLabel}</span>
        </div>
      )}

      {dbPlan?.tables && <DatabaseTableDiffList tables={dbPlan.tables} />}

      {target.database ? (
        <div>
          <Label htmlFor="restore-database" className={styles.label}>
            {t("restore.targetDatabase")}
          </Label>
          <Input
            id="restore-database"
            value={page.database}
            onChange={(e) => {
              page.onDatabaseChange(e.target.value)
            }}
            placeholder={target.database}
            className={planStyles.monoInput}
          />
          <p className={styles.fieldHint}>{t("restore.targetDatabaseHint")}</p>
        </div>
      ) : (
        <div>
          <p className={styles.sectionTitle}>{t("restore.sqlitePath")}</p>
          <p className={planStyles.monoValue}>{target.path}</p>
        </div>
      )}

      {page.planLoading && <p className={styles.fieldHint}>{t("common.loading")}</p>}
      {page.planError && <p className={planStyles.errorHint}>{page.planError.message}</p>}
      {dbPlan?.snapshotNote && <p className={styles.fieldHint}>{t("restore.databaseSnapshotNote", { note: dbPlan.snapshotNote })}</p>}
      {dbPlan?.currentNote && <p className={styles.fieldHint}>{t("restore.databaseNote", { note: dbPlan.currentNote })}</p>}
      <p className={styles.fieldHint}>{t("restore.databaseSizeHint")}</p>
      <p className={planStyles.warningNote}>{t("restore.databaseWarning")}</p>
    </div>
  )
}

export { DatabasePlan }
