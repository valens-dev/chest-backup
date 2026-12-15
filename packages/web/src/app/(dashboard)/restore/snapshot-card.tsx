"use client"

import { useTranslation } from "react-i18next"
import { DestinationType, RestoreMode } from "@chest-backup/shared"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { destLabel, formatDateTime, formatNumber, formatSize } from "@/lib/utils"
import { useRestorePage } from "./restore-page-context"
import * as styles from "./page.styles"

const SnapshotCard = () => {
  const { t } = useTranslation()
  const page = useRestorePage()
  const sourceTargets = page.mode === RestoreMode.Database ? page.dbTargets : page.volumeTargets
  const snapshotOptions = (page.snapshots ?? []).map((snapshot) => {
    const isCurrent = snapshot.key === page.periodKey
    const fileCount = isCurrent && page.snapshotCount ? page.snapshotCount.fileCount : snapshot.fileCount
    const totalSize = isCurrent && page.snapshotCount ? page.snapshotCount.totalSize : snapshot.totalSize
    const suffix = ` · ${t("restore.filesCount", { files: formatNumber(fileCount ?? 0) })} · ${formatSize(totalSize ?? 0)}`
    return { key: snapshot.key, label: `${snapshot.key}${fileCount !== null ? suffix : ""}` }
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className={styles.cardTitle}>{t("restore.snapshot")}</CardTitle>
      </CardHeader>
      <CardContent className={styles.cardContent}>
        <Tabs value={page.mode} onValueChange={page.onModeChange}>
          <TabsList>
            <TabsTrigger value={RestoreMode.Files}>{t("restore.modeFiles")}</TabsTrigger>
            <TabsTrigger value={RestoreMode.Database} disabled={page.targetsLoading || !page.dbTargets.length}>
              {t("restore.modeDatabase")}
            </TabsTrigger>
            <TabsTrigger value={RestoreMode.Volume} disabled={page.targetsLoading || !page.volumeTargets.length}>
              {t("restore.modeVolume")}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          <Label htmlFor="restore-dest" className={styles.label}>
            {t("restore.destination")}
          </Label>
          <Select
            id="restore-dest"
            value={page.destId ?? ""}
            onChange={(e) => {
              page.onDestChange(e.target.value)
            }}
            disabled={page.destLoading}
          >
            <option value="">{t("restore.selectDestination")}</option>
            {(page.destinations ?? []).map((destination) => (
              <option key={destination.id} value={destination.id}>
                {destLabel(destination)} ({destination.type === DestinationType.Local ? t("destinations.local") : t("destinations.sftp")})
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="restore-snapshot" className={styles.label}>
            {t("restore.snapshotPeriod")}
          </Label>
          <Select
            id="restore-snapshot"
            value={page.periodKey ?? ""}
            onChange={(e) => {
              page.onPeriodChange(e.target.value || null)
            }}
            disabled={!page.destId || page.snapLoading}
          >
            <option value="">{page.snapLoading ? t("common.loading") : t("restore.selectSnapshot")}</option>
            {snapshotOptions.map((snapshot) => (
              <option key={snapshot.key} value={snapshot.key}>
                {snapshot.label}
              </option>
            ))}
          </Select>
          {page.snapshot?.createdAt && <p className={styles.fieldHint}>{formatDateTime(page.snapshot.createdAt)}</p>}
        </div>

        {page.mode !== RestoreMode.Files && (
          <div>
            <Label htmlFor="restore-source" className={styles.label}>
              {t("restore.source")}
            </Label>
            <Select
              id="restore-source"
              value={page.sourceId ?? ""}
              onChange={(e) => {
                page.onSourceChange(e.target.value)
              }}
              disabled={page.targetsLoading || !sourceTargets.length}
            >
              <option value="">{t("restore.selectSource")}</option>
              {sourceTargets.map((target) => (
                <option key={target.sourceId} value={target.sourceId}>
                  {target.label}
                </option>
              ))}
            </Select>
          </div>
        )}

        {!page.destId && !page.destLoading && <p className={styles.hint}>{t("restore.noDestinationHint")}</p>}
      </CardContent>
    </Card>
  )
}

export { SnapshotCard }
