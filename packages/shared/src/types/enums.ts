enum SourceErrorCode {
  Duplicate = "duplicate_source",
  NotFound = "source_not_found",
}

enum DestinationType {
  Local = "local",
  Sftp = "sftp",
  S3 = "s3",
  Ftp = "ftp",
}

enum RunStatus {
  Success = "success",
  Partial = "partial",
  Failed = "failed",
  Skipped = "skipped",
  Running = "running",
}

enum RunTrigger {
  Manual = "manual",
  Scheduled = "scheduled",
}

enum LogLevel {
  Debug = "debug",
  Info = "info",
  Warn = "warn",
  Error = "error",
  Fatal = "fatal",
}

enum RestoreMode {
  Files = "files",
  Database = "database",
  Volume = "volume",
}

enum RestoreDiffStatus {
  New = "new",
  Changed = "changed",
  Same = "same",
  Conflict = "conflict",
}

enum RestoreDatabaseTableStatus {
  New = "new",
  Removed = "removed",
  Changed = "changed",
  Same = "same",
}

enum RestoreStatus {
  Running = "running",
  Success = "success",
  Partial = "partial",
  Failed = "failed",
  Cancelled = "cancelled",
}

enum RestorePhase {
  Queued = "queued",
  Restoring = "restoring",
  Completed = "completed",
  Failed = "failed",
  Cancelled = "cancelled",
}

enum RestoreFileStatus {
  Restored = "restored",
  Skipped = "skipped",
  Failed = "failed",
}

enum RunSort {
  Newest = "newest",
  Oldest = "oldest",
  Duration = "duration",
  Size = "size",
}

export {
  SourceErrorCode,
  DestinationType,
  RunStatus,
  RunTrigger,
  LogLevel,
  RestoreMode,
  RestoreDiffStatus,
  RestoreDatabaseTableStatus,
  RestoreStatus,
  RestorePhase,
  RestoreFileStatus,
  RunSort,
}
