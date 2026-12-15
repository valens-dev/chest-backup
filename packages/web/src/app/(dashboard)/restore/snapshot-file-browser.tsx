"use client"

import { useTranslation } from "react-i18next"
import { Search } from "lucide-react"
import { RestoreMode } from "@chest-backup/shared"
import { Input } from "@/components/ui/input"
import { formatNumber } from "@/lib/utils"
import { DiffSummary } from "./diff-summary"
import { FileTree, FileTreeContext } from "./file-tree"
import { useRestorePage } from "./restore-page-context"
import * as styles from "./page.styles"
import * as planStyles from "./plan.styles"

const SnapshotFileBrowser = () => {
  const { t } = useTranslation()
  const page = useRestorePage()
  const allSelected = page.mode === RestoreMode.Volume && page.selectedCount === 0
  const selectionLabel = allSelected
    ? t("restore.selectedAll")
    : `${formatNumber(page.selectedCount)} / ${formatNumber(page.treeFiles.length)} ${t("restore.selected")}`
  const summaryLabel = page.selectedCount > 0 ? t("restore.diffSelection") : t("restore.diffAll")

  return (
    <div className={styles.fileTreeWrap}>
      {page.displaySummary && <DiffSummary summary={page.displaySummary} label={summaryLabel} />}
      {page.planError && <p className={planStyles.errorHint}>{page.planError.message}</p>}

      <div className={styles.fileToolbar}>
        <div className={styles.searchWrap}>
          <Search className={styles.searchIcon} />
          <Input
            value={page.search}
            onChange={(e) => {
              page.onSearchChange(e.target.value)
            }}
            placeholder={t("restore.searchFiles")}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.fileMeta}>
          <span>{selectionLabel}</span>
        </div>
      </div>

      <FileTreeContext.Provider value={page.fileTreeValue}>
        <FileTree />
      </FileTreeContext.Provider>
    </div>
  )
}

export { SnapshotFileBrowser }
