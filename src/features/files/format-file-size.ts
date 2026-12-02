const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const
const STEP = 1024

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0)
    return '0 B'
  let value = bytes
  let unitIndex = 0
  while (value >= STEP && unitIndex < UNITS.length - 1) {
    value /= STEP
    unitIndex += 1
  }
  if (unitIndex === 0)
    return `${Math.round(value)} ${UNITS[0]}`
  const rounded = value >= 100
    ? Math.round(value)
    : Number(value.toFixed(1))
  return `${rounded} ${UNITS[unitIndex]}`
}
