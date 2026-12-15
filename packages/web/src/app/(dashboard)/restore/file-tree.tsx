"use client"

import { createContext, useContext, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { ChevronRight, Folder, FolderOpen, File as FileIcon } from "lucide-react"
import { RestoreDiffStatus } from "@chest-backup/shared"
import { buildTree, collectPaths } from "@/lib/restore-tree"
import type { FileRowProps, DirRowProps, TreeItemProps, TreeFileNode, TreeNode, FileTreeContextValue } from "@/types/file-tree"
import { formatNumber, formatSize, cn } from "@/lib/utils"
import * as styles from "./file-tree.styles"

const FileTreeContext = createContext<FileTreeContextValue | null>(null)

const diffClass = {
  [RestoreDiffStatus.New]: styles.diffNew,
  [RestoreDiffStatus.Changed]: styles.diffChanged,
  [RestoreDiffStatus.Same]: styles.diffSame,
  [RestoreDiffStatus.Conflict]: styles.diffConflict,
}

const diffLabelKey = {
  [RestoreDiffStatus.New]: "restore.diffNew",
  [RestoreDiffStatus.Changed]: "restore.diffChanged",
  [RestoreDiffStatus.Same]: "restore.diffSame",
  [RestoreDiffStatus.Conflict]: "restore.diffConflict",
}

const matchesSearch = (node: TreeNode | TreeFileNode, needle: string): boolean => node.name.toLowerCase().includes(needle)

const nodeMatches = (node: TreeNode, needle: string): boolean =>
  matchesSearch(node, needle) || node.files.some((f) => matchesSearch(f, needle)) || node.children.some((child) => nodeMatches(child, needle))

const useFileTree = (): FileTreeContextValue => {
  const context = useContext(FileTreeContext)
  if (!context) throw new Error("File tree components must be used within FileTreeContext")
  return context
}

const FileRow = ({ file }: FileRowProps) => {
  const { t } = useTranslation()
  const page = useFileTree()
  const diff = page.diff?.[file.path]

  return (
    <label className={cn(styles.row, styles.fileRow, page.selected.has(file.path) && styles.rowSelected)} title={diff?.target} data-path={file.path}>
      <input
        type="checkbox"
        data-file-checkbox
        className={styles.checkbox}
        checked={page.selected.has(file.path)}
        onChange={() => {
          page.onTogglePath(file.path)
        }}
      />
      <FileIcon className={styles.fileIcon} />
      <span className={styles.fileName}>{file.name}</span>
      {diff && <span className={cn(styles.diffBadge, diffClass[diff.status])}>{t(diffLabelKey[diff.status])}</span>}
      {diff?.status === RestoreDiffStatus.Changed && diff.currentSize !== null && <span className={styles.fileCurrentSize}>{formatSize(diff.currentSize)}</span>}
      <span className={styles.fileSize}>{formatSize(file.size)}</span>
    </label>
  )
}

const DirRow = ({ node, expanded, selectionState }: DirRowProps) => {
  const { t } = useTranslation()
  const page = useFileTree()

  return (
    <div className={cn(styles.row, styles.dirRow)}>
      <button
        type="button"
        className={styles.chevronBtn}
        onClick={() => {
          page.onToggleExpand(node.path)
        }}
        aria-label={t(expanded ? "common.collapse" : "common.expand")}
      >
        <ChevronRight className={cn(styles.chevron, expanded && styles.chevronOpen)} />
      </button>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={selectionState === "all"}
        ref={(el) => {
          if (el) el.indeterminate = selectionState === "some"
        }}
        onChange={() => {
          const paths: string[] = []
          collectPaths(node, paths)
          page.onToggleMany(paths, selectionState !== "all")
        }}
      />
      {expanded ? <FolderOpen className={styles.dirIcon} /> : <Folder className={styles.dirIcon} />}
      <span className={styles.dirName}>{node.name}</span>
      <span className={styles.count}>({formatNumber(node.fileCount)})</span>
    </div>
  )
}

const TreeItem = ({ node, depth }: TreeItemProps) => {
  const page = useFileTree()
  const isExpanded = page.expandedDirs.has(node.path)
  const visibleChildren = page.needle ? node.children.filter((child) => nodeMatches(child, page.needle)) : node.children
  const visibleFiles = page.needle ? node.files.filter((f) => matchesSearch(f, page.needle)) : node.files

  const allPaths: string[] = []
  collectPaths(node, allPaths)
  const selectedCount = allPaths.filter((path) => page.selected.has(path)).length
  const selectionState: "none" | "some" | "all" = selectedCount === 0 ? "none" : selectedCount === allPaths.length ? "all" : "some"

  return (
    <div>
      <DirRow node={node} expanded={isExpanded || !!page.needle} selectionState={selectionState} />
      {(isExpanded || !!page.needle) && (
        <div className={styles.children}>
          {visibleFiles.map((file) => (
            <FileRow key={file.path} file={file} />
          ))}
          {visibleChildren.map((child) => (
            <TreeItem key={child.path} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

const FileTree = () => {
  const { t } = useTranslation()
  const page = useFileTree()
  const tree = useMemo(() => buildTree(page.files), [page.files])

  return (
    <div className={styles.tree}>
      {tree.children.map((child) => (
        <TreeItem key={child.path} node={child} depth={0} />
      ))}
      {tree.files.map((file) => (
        <FileRow key={file.path} file={file} />
      ))}
      {tree.children.length === 0 && tree.files.length === 0 && <p className={styles.empty}>{t("restore.noFiles")}</p>}
    </div>
  )
}

export { FileTree, FileTreeContext }
