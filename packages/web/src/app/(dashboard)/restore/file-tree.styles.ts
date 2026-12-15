const tree = "max-h-[26rem] overflow-auto rounded-lg border"
const row = "flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted/40 transition-colors"
const dirRow = "cursor-default"
const fileRow = "cursor-pointer"
const rowSelected = "bg-primary/5"
const children = "border-l border-border ml-5 pl-2"
const chevronBtn = "flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-muted cursor-pointer"
const chevron = "h-3.5 w-3.5 text-muted-foreground transition-transform"
const chevronOpen = "rotate-90"
const checkbox = "h-4 w-4 shrink-0 accent-[var(--color-primary)]"
const dirIcon = "h-4 w-4 shrink-0 text-amber-500"
const fileIcon = "h-4 w-4 shrink-0 text-muted-foreground"
const dirName = "min-w-0 flex-1 truncate font-medium"
const fileName = "min-w-0 flex-1 truncate font-mono text-xs"
const fileSize = "shrink-0 text-xs text-muted-foreground"
const count = "shrink-0 text-xs text-muted-foreground"
const empty = "py-8 text-center text-sm text-muted-foreground"
const diffBadge = "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
const diffNew = "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
const diffChanged = "bg-amber-500/15 text-amber-600 dark:text-amber-400"
const diffSame = "bg-muted text-muted-foreground"
const diffConflict = "bg-destructive/15 text-destructive"
const fileCurrentSize = "shrink-0 text-xs text-muted-foreground line-through"

export {
  tree,
  row,
  dirRow,
  fileRow,
  rowSelected,
  children,
  chevronBtn,
  chevron,
  chevronOpen,
  checkbox,
  dirIcon,
  fileIcon,
  dirName,
  fileName,
  fileSize,
  count,
  empty,
  diffBadge,
  diffNew,
  diffChanged,
  diffSame,
  diffConflict,
  fileCurrentSize,
}
