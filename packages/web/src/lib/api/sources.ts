import type { ContainerVolume, Source, SourceExclusions } from "@chest-backup/shared"
import type { PostgresDatabasesRequest } from "@/types/sources"
import type { MutationBody } from "@/types/mutations"
import { apiFetch } from "./core"

const fetchSources = () => apiFetch<Source[]>("/api/sources")
const fetchSource = (id: string) => apiFetch<Source>(`/api/sources/${id}`)
const createSource = (data: MutationBody) => apiFetch<Source>("/api/sources", { method: "POST", body: JSON.stringify(data) })
const updateSource = (id: string, data: MutationBody) => apiFetch<Source>(`/api/sources/${id}`, { method: "PUT", body: JSON.stringify(data) })
const deleteSource = (id: string) => apiFetch<undefined>(`/api/sources/${id}`, { method: "DELETE" })

const fetchSourceExclusions = () => apiFetch<SourceExclusions>("/api/sources/exclusions")
const fetchDockerContainers = () => apiFetch<string[]>("/api/sources/containers")
const fetchContainerVolumes = (containerName: string) =>
  apiFetch<ContainerVolume[]>(`/api/sources/containers/${encodeURIComponent(containerName)}/volumes`)
const fetchPostgresDatabases = (data: PostgresDatabasesRequest) =>
  apiFetch<string[]>("/api/sources/databases", { method: "POST", body: JSON.stringify(data) })

export { fetchSources, fetchSource, createSource, updateSource, deleteSource, fetchSourceExclusions, fetchDockerContainers, fetchContainerVolumes, fetchPostgresDatabases }
