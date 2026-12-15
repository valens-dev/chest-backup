import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatNumber, formatSize, formatSpeed, formatDuration, cn, destLabel } from "@/lib/utils"
import { DestinationType, RestoreMode, RestoreStatus } from "@chest-backup/shared"
import type { RestoreModeLabels } from "@/types/restore"
import type { JobPanelProps, RestoreStatusMeta } from "@/types/ui"
import { RotateCcw, CheckCircle2, XCircle, AlertTriangle, HardDrive, Network, Clock, ShieldCheck } from "lucide-react"
import * as styles from "./page.styles"
import * as planStyles from "./plan.styles"

const statusMeta: Record<RestoreStatus, RestoreStatusMeta> = {
  [RestoreStatus.Running]: { variant: "default", labelKey: "restore.statusRunning" },
  [RestoreStatus.Success]: { variant: "success", labelKey: "restore.statusSuccess" },
  [RestoreStatus.Partial]: { variant: "warning", labelKey: "restore.statusPartial" },
  [RestoreStatus.Failed]: { variant: "destructive", labelKey: "restore.statusFailed" },
  [RestoreStatus.Cancelled]: { variant: "secondary", labelKey: "restore.statusCancelled" },
}

const modeLabelKey: RestoreModeLabels = {
  [RestoreMode.Files]: "restore.modeFiles",
  [RestoreMode.Database]: "restore.modeDatabase",
  [RestoreMode.Volume]: "restore.modeVolume",
}

const statusIcon: Partial<Record<RestoreStatus, ReactNode>> = {
  [RestoreStatus.Success]: <CheckCircle2 className={styles.jobStatusSuccess} />,
  [RestoreStatus.Partial]: <AlertTriangle className={styles.jobStatusWarning} />,
  [RestoreStatus.Failed]: <XCircle className={styles.jobStatusError} />,
  [RestoreStatus.Cancelled]: <XCircle className={styles.jobStatusMuted} />,
}

const JobPanel = ({ job }: JobPanelProps) => {
  const { t } = useTranslation()
  const pct = job.totalFiles > 0 ? Math.round((job.completedFiles / job.totalFiles) * 100) : 0
  const filePct = job.currentFileTotal > 0 ? Math.round((job.currentFileBytes / job.currentFileTotal) * 100) : 0
  const isRunning = job.status === RestoreStatus.Running
  const progressBarClass = isRunning
    ? styles.progressBarRunning
    : job.status === RestoreStatus.Failed
      ? styles.progressBarError
      : styles.progressBarCompleted
  const failedCountClass = job.failedCount > 0 ? styles.statValueFailed : styles.statValue

  return (
    <Card className={cn(styles.jobCard, isRunning && styles.jobCardRunning, job.status === RestoreStatus.Failed && styles.jobCardFailed, !isRunning && job.status !== RestoreStatus.Failed && styles.jobCardDone)}>
      <CardHeader className={styles.jobHeaderRow}>
        <div className={styles.jobTitleGroup}>
          {isRunning ? (
            <span className={styles.liveDot}>
              <span className={styles.liveDotPing} />
              <span className={styles.liveDotCore} />
            </span>
          ) : (
            statusIcon[job.status]
          )}
          <CardTitle className={styles.jobTitle}>{isRunning ? t("restore.jobTitle") : t(statusMeta[job.status].labelKey)}</CardTitle>
        </div>
        <div className={styles.jobHeaderStats}>
          {job.dryRun && <Badge variant="secondary">{t("restore.dryRun")}</Badge>}
          {job.speed > 0 && <span className={styles.speedLabel}>{formatSpeed(job.speed)}</span>}
          <span>{formatNumber(job.completedFiles)}/{formatNumber(job.totalFiles)}</span>
        </div>
      </CardHeader>
      <CardContent className={styles.jobContent}>
        <div className={styles.progressTrack}>
          <motion.div
            className={progressBarClass}
            initial={{ width: 0 }}
            animate={{ width: `${String(pct)}%` }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
          {isRunning && pct < 100 && (
            <div className={styles.barRipple}>
              <div className={styles.barRippleInner} />
            </div>
          )}
        </div>

        <div className={styles.jobMeta}>
          <span>
            {job.destinationType === DestinationType.Local ? <HardDrive className={styles.destIcon} /> : <Network className={styles.destIcon} />}
            {destLabel({ name: job.destinationName, path: job.destinationPath })}
          </span>
          <span>· {t(modeLabelKey[job.mode])}</span>
          {job.sourceLabel && <span>· {job.sourceLabel}</span>}
          <span>· {job.periodKey} → <span className={styles.monoText}>{job.targetRoot || "—"}</span></span>
          {!isRunning && (
            <span>
              · <Clock className={styles.jobClock} /> {t("restore.filesCount", { files: formatNumber(job.completedFiles) })}
              {typeof job.durationMs === "number" && ` · ${formatDuration(job.durationMs)}`}
            </span>
          )}
        </div>

        <div className={styles.statGrid}>
          <div className={styles.statBox}>
            <p className={styles.statValue}>{formatNumber(job.restoredCount)}</p>
            <p className={styles.statLabel}>{t("restore.statRestored")}</p>
          </div>
          <div className={styles.statBox}>
            <p className={styles.statValue}>{formatNumber(job.skippedCount)}</p>
            <p className={styles.statLabel}>{t("restore.statSkipped")}</p>
          </div>
          <div className={styles.statBox}>
            <p className={failedCountClass}>{formatNumber(job.failedCount)}</p>
            <p className={styles.statLabel}>{t("restore.statFailed")}</p>
          </div>
          <div className={styles.statBox}>
            <p className={styles.statValue}>{formatSize(job.restoredBytes)}</p>
            <p className={styles.statLabel}>{t("restore.statBytes")}</p>
          </div>
        </div>

        {job.currentPath && isRunning && (
          <div className={styles.currentFileWrap}>
            <div className={styles.currentFile} title={job.currentPath}>
              <RotateCcw className={styles.jobSpinIcon} />
              <span className={styles.currentFilePath}>{job.currentPath}</span>
              {job.currentFileTotal > 0 && (
                <span className={styles.currentFileBytes}>
                  {formatSize(job.currentFileBytes)} / {formatSize(job.currentFileTotal)}
                </span>
              )}
            </div>
            {job.currentFileTotal > 0 && (
              <div className={styles.fileProgressTrack}>
                <motion.div
                  className={styles.progressBarRunning}
                  initial={{ width: 0 }}
                  animate={{ width: `${String(filePct)}%` }}
                  transition={{ duration: 0.2, ease: "linear" }}
                />
              </div>
            )}
          </div>
        )}

        {job.safetyPath && (
          <p className={planStyles.safetyLine}>
            <ShieldCheck className={planStyles.safetyIcon} />
            {t("restore.jobSafety")} <span className={styles.monoText}>{job.safetyPath}</span>
          </p>
        )}

        {job.errors.length > 0 && (
          <div className={styles.errorList}>
            {job.errors.map((error, index) => (
              <p key={`${error}-${String(index)}`} className={styles.errorItem}>
                {error}
              </p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { JobPanel }
