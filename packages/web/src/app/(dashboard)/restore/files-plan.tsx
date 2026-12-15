"use client"

import { useTranslation } from "react-i18next"
import { FileSkeleton } from "./file-skeleton"
import { useRestorePage } from "./restore-page-context"
import { SnapshotFileBrowser } from "./snapshot-file-browser"
import * as styles from "./page.styles"

const FilesPlan = () => {
  const { t } = useTranslation()
  const page = useRestorePage()

  if (!page.periodKey) return <p className={styles.emptyText}>{t("restore.selectSnapshotFirst")}</p>
  if (page.filesLoading) return <FileSkeleton />
  if (!page.treeFiles.length) return <p className={styles.emptyText}>{t("restore.noFiles")}</p>
  return <SnapshotFileBrowser />
}

export { FilesPlan }
