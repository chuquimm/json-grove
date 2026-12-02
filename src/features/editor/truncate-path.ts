export function truncatePathMiddle(path: string, maxLength = 56): string {
  if (path.length <= maxLength)
    return path
  if (maxLength <= 3)
    return path.slice(0, maxLength)

  const ellipsis = '…'
  const budget = maxLength - ellipsis.length
  const tailLength = Math.ceil(budget * 0.6)
  const headLength = budget - tailLength
  return `${path.slice(0, headLength)}${ellipsis}${path.slice(path.length - tailLength)}`
}
