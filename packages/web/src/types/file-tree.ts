import type { RestoreSnapshotFile } from "@chest-backup/shared"
import type { DiffByPath } from "./restore"

interface TreeFileNode {
  kind: "file"
  name: string
  path: string
  size: number
}

interface TreeNode {
  kind: "dir"
  name: string
  path: string
  children: TreeNode[]
  files: TreeFileNode[]
  fileCount: number
  totalSize: number
}

interface FileRowProps {
  file: TreeFileNode
}

interface DirRowProps {
  node: TreeNode
  expanded: boolean
  selectionState: "none" | "some" | "all"
}

interface TreeItemProps {
  node: TreeNode
  depth: number
}

interface FileTreeContextValue {
  files: RestoreSnapshotFile[]
  needle: string
  selected: Set<string>
  diff?: DiffByPath
  expandedDirs: Set<string>
  onToggleExpand: (path: string) => void
  onTogglePath: (path: string) => void
  onToggleMany: (paths: string[], select: boolean) => void
}

export type { TreeFileNode, TreeNode, FileRowProps, DirRowProps, TreeItemProps, FileTreeContextValue }
