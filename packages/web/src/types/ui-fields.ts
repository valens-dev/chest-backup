import type { ContainerVolume } from "@chest-backup/shared"

interface SourceFormFields {
  form: Record<string, unknown>
  update: (key: string, value: unknown) => void
}

interface ContainerListFields {
  containers: string[]
  containersLoading: boolean
  containersError: string
}

interface ContainerVolumeListFields extends ContainerListFields {
  volumes: ContainerVolume[]
  volumesError: string
}

interface PostgresFieldsProps extends SourceFormFields {
  isContainer: boolean
}

type SqliteFieldsProps = SourceFormFields & ContainerListFields

type ContainerVolumeFieldsProps = SourceFormFields & ContainerVolumeListFields

interface EditSourceFieldsProps extends SourceFormFields, ContainerVolumeListFields {
  type: string
}

interface ContainerSelectProps {
  id?: string
  label: string
  value: string
  onChange: (value: string) => void
  containers: string[]
  loading: boolean
  error: string
  allowCustomValue?: boolean
}

interface PostgresDatabasesParams {
  type: string
  host: string
  port: number
  user: string
  password: string
  containerName: string
  isPostgres: boolean
  fieldsReady: boolean
}

export type {
  PostgresFieldsProps,
  SqliteFieldsProps,
  ContainerVolumeFieldsProps,
  EditSourceFieldsProps,
  ContainerSelectProps,
  PostgresDatabasesParams,
}
