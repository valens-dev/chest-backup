interface RestoreJobStart {
  id?: string
}

interface RestoreJobStatus {
  status?: string
}

interface RestoreJobStartResponse {
  data?: RestoreJobStart
}

interface RestoreJobStatusResponse {
  data?: RestoreJobStatus
}

export type { RestoreJobStart, RestoreJobStatus, RestoreJobStartResponse, RestoreJobStatusResponse }
