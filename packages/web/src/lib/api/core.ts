import { SourceErrorCode, type ApiResponse } from "@chest-backup/shared"
import type { ApiErrorBody, ApiQueryParams } from "@/types/api"

const BASE_URL = ""

const getAuthHeader = (): string | undefined => {
  const stored = localStorage.getItem("auth")
  return stored ? `Basic ${stored}` : undefined
}

const toApiError = (body: ApiErrorBody | null, status: number): Error =>
  Object.assign(new Error(body?.message ?? body?.error ?? `API error ${String(status)}`), { code: body?.code })

const isDuplicateSourceError = (err: unknown): boolean =>
  err instanceof Error && "code" in err && err.code === SourceErrorCode.Duplicate

const parseErrorBody = async (response: Response): Promise<ApiErrorBody | null> => {
  try {
    return (await response.json()) as ApiErrorBody
  } catch (err) {
    console.warn("failed to parse API error response", err)
    return null
  }
}

const apiFetch = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const auth = getAuthHeader()
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: Object.assign(
      { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
      init?.headers,
    ),
    ...init,
  })

  if (!response.ok) throw toApiError(await parseErrorBody(response), response.status)

  const json = (await response.json()) as ApiResponse<T>
  if (!json.success || json.data === undefined) throw toApiError(json, response.status)
  return json.data
}

const toParams = (query: ApiQueryParams): string => {
  const params = new URLSearchParams()
  Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .forEach(([key, value]) => {
      params.set(key, String(value))
    })
  const serialized = params.toString()
  return serialized ? `?${serialized}` : ""
}

export { BASE_URL, apiFetch, getAuthHeader, isDuplicateSourceError, toApiError, toParams }
