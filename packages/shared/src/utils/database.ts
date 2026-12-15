const DATABASE_NAME_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,62}$/

const isDatabaseName = (value: string): boolean => DATABASE_NAME_PATTERN.test(value.trim())

export { DATABASE_NAME_PATTERN, isDatabaseName }
