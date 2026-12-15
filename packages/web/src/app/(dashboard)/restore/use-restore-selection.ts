import { useEffect, useState } from "react"

const useRestoreSelection = (resetKey: string) => {
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set())

  useEffect(() => {
    setSelected(new Set())
    setSearch("")
    setExpandedDirs(new Set())
  }, [resetKey])

  const toggleOne = (path: string): void => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const toggleMany = (paths: string[], select: boolean): void => {
    setSelected((prev) => {
      const next = new Set(prev)

      for (const path of paths) {
        if (select) next.add(path)
        else next.delete(path)
      }
      return next
    })
  }

  const toggleExpand = (path: string): void => {
    setExpandedDirs((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  return { search, setSearch, selected, expandedDirs, toggleOne, toggleMany, toggleExpand }
}

export { useRestoreSelection }
