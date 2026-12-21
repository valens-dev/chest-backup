const TRAILING_SLASHES = /[\\/]+$/
const LEADING_SLASHES = /^[\\/]+/
const WINDOWS_DRIVE = /^([A-Za-z]):/

const normalizeBase = (base: string): string => {
  const trimmed = base.replace(TRAILING_SLASHES, "")
  return trimmed.length > 0 ? trimmed : base.startsWith("/") ? "/" : trimmed
}

const cleanRelativePath = (sourcePath: string): string => {
  const forward = sourcePath.replace(/\\/g, "/").replace(LEADING_SLASHES, "")
  const unc = forward.replace(/^\/+/, "")
  const normalizedDrive = unc.replace(WINDOWS_DRIVE, "$1")
  return normalizedDrive.replace(LEADING_SLASHES, "")
}

const mirrorPathFor = (base: string, sourcePath: string): string => `${normalizeBase(base)}/${cleanRelativePath(sourcePath)}`

export { normalizeBase, cleanRelativePath, mirrorPathFor }
