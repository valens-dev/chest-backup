"use client"

import { useTranslation } from "react-i18next"
import { RestoreDatabaseTableStatus } from "@chest-backup/shared"
import { cn, formatNumber } from "@/lib/utils"
import type { DatabaseTableDiffListProps, DatabaseTableRowProps } from "@/types/restore"
import * as styles from "./page.styles"
import * as planStyles from "./plan.styles"

const tableStatusClass: Record<RestoreDatabaseTableStatus, string> = {
  [RestoreDatabaseTableStatus.New]: planStyles.diffChipNew,
  [RestoreDatabaseTableStatus.Removed]: planStyles.diffChipConflict,
  [RestoreDatabaseTableStatus.Changed]: planStyles.diffChipChanged,
  [RestoreDatabaseTableStatus.Same]: planStyles.diffChipSame,
}

const tableStatusLabelKey: Record<RestoreDatabaseTableStatus, string> = {
  [RestoreDatabaseTableStatus.New]: "restore.diffNew",
  [RestoreDatabaseTableStatus.Removed]: "restore.diffRemoved",
  [RestoreDatabaseTableStatus.Changed]: "restore.diffChanged",
  [RestoreDatabaseTableStatus.Same]: "restore.databaseTableSame",
}

const rowCountLabel = (rows: number | null): string => (rows === null ? "—" : formatNumber(rows))

const DatabaseTableRow = ({ table }: DatabaseTableRowProps) => {
  const { t } = useTranslation()
  const snapshotRows = rowCountLabel(table.snapshotRows)
  const currentRows = rowCountLabel(table.currentRows)
  const statusLabel = t(tableStatusLabelKey[table.status])

  return (
    <div className={planStyles.tableRow} data-database-table={table.name} data-database-status={table.status}>
      <span className={planStyles.tableName}>{table.name}</span>
      {table.schemaChanged && <span className={planStyles.schemaBadge}>{t("restore.databaseSchemaChanged")}</span>}
      <span className={planStyles.tableRows}>
        {snapshotRows} → {currentRows}
      </span>
      <span className={cn(planStyles.diffChip, tableStatusClass[table.status])}>{statusLabel}</span>
    </div>
  )
}

const DatabaseTableDiffList = ({ tables }: DatabaseTableDiffListProps) => {
  const { t } = useTranslation()
  if (!tables.length) return null

  return (
    <div className={planStyles.tableSection}>
      <p className={styles.sectionTitle}>{t("restore.databaseTables")}</p>
      <div className={planStyles.tableList}>
        {tables.map((table) => (
          <DatabaseTableRow key={table.name} table={table} />
        ))}
      </div>
    </div>
  )
}

export { DatabaseTableRow, DatabaseTableDiffList }
