import type { Session } from '../../shared/session/session.ts'

export interface BreadcrumbSegment {
  label: string
  path: string
}

function trimTrailingSlash(path: string): string {
  if (path.length <= 1)
    return path
  return path.replace(/\/+$/, '') || '/'
}

function lastSegment(path: string): string {
  const normalized = trimTrailingSlash(path)
  if (normalized === '/')
    return '/'
  const index = normalized.lastIndexOf('/')
  return index >= 0
    ? normalized.slice(index + 1)
    : normalized
}

export function parentDirectory(filePath: string): string | null {
  const normalized = trimTrailingSlash(filePath)
  const index = normalized.lastIndexOf('/')
  if (index < 0)
    return null
  return index === 0
    ? '/'
    : normalized.slice(0, index)
}

export function findContainingRoot(path: string, roots: readonly string[]): string | null {
  const target = trimTrailingSlash(path)
  let best: string | null = null
  for (const rawRoot of roots) {
    const root = trimTrailingSlash(rawRoot)
    const matches = root === '/'
      ? target.startsWith('/')
      : target === root || target.startsWith(`${root}/`)
    if (matches && (best === null || root.length > best.length))
      best = root
  }
  return best
}

export function buildBreadcrumbs(currentPath: string, roots: readonly string[]): BreadcrumbSegment[] {
  const target = trimTrailingSlash(currentPath)
  const root = findContainingRoot(target, roots)
  if (root === null)
    return []

  const segments: BreadcrumbSegment[] = [
    {
      label: lastSegment(root),
      path: root,
    },
  ]
  if (target === root)
    return segments

  const relative = root === '/'
    ? target.slice(1)
    : target.slice(root.length + 1)

  let accumulated = root
  for (const part of relative.split('/').filter(Boolean)) {
    accumulated = accumulated === '/'
      ? `/${part}`
      : `${accumulated}/${part}`
    segments.push({ label: part, path: accumulated })
  }
  return segments
}

export function resolveStartDirectory(
  session: Pick<Session, 'initialDirectory' | 'initialFile'>,
  roots: readonly string[],
): string | null {
  if (session.initialDirectory && findContainingRoot(session.initialDirectory, roots) !== null)
    return trimTrailingSlash(session.initialDirectory)
  if (session.initialFile) {
    const folder = parentDirectory(session.initialFile)
    if (folder && findContainingRoot(folder, roots) !== null)
      return folder
  }
  return roots[0]
    ? trimTrailingSlash(roots[0])
    : null
}
