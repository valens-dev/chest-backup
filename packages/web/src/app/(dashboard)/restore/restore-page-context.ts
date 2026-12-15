import { createContext, useContext } from "react"
import type { RestorePageContextValue } from "@/types/restore-page"

const RestorePageContext = createContext<RestorePageContextValue | null>(null)

const useRestorePage = (): RestorePageContextValue => {
  const context = useContext(RestorePageContext)
  if (!context) throw new Error("Restore page components must be used within RestorePageContext")
  return context
}

export { RestorePageContext, useRestorePage }
