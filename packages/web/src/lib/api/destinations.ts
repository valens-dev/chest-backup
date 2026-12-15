import type { Destination } from "@chest-backup/shared"
import type { DestinationUsage } from "@/types/backup"
import type { MutationBody } from "@/types/mutations"
import { apiFetch } from "./core"

const fetchDestinations = () => apiFetch<Destination[]>("/api/destinations")
const fetchDestination = (id: string) => apiFetch<Destination>(`/api/destinations/${id}`)
const fetchDestinationUsage = (id: string) => apiFetch<DestinationUsage>(`/api/destinations/${id}/usage`)
const createDestination = (data: MutationBody) => apiFetch<Destination>("/api/destinations", { method: "POST", body: JSON.stringify(data) })
const updateDestination = (id: string, data: MutationBody) => apiFetch<Destination>(`/api/destinations/${id}`, { method: "PUT", body: JSON.stringify(data) })
const deleteDestination = (id: string) => apiFetch<undefined>(`/api/destinations/${id}`, { method: "DELETE" })

export { fetchDestinations, fetchDestination, fetchDestinationUsage, createDestination, updateDestination, deleteDestination }
