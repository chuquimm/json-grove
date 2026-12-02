export function isJsonlPath(path: string | null): boolean {
  return path !== null && path.toLowerCase().endsWith('.jsonl')
}

export function parseJsonInput(content: string, isJsonl: boolean): unknown {
  if (!isJsonl)
    return JSON.parse(content) as unknown

  const records: unknown[] = []
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (trimmed)
      records.push(JSON.parse(trimmed) as unknown)
  }
  return records
}
