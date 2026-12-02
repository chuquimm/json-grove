import type { HealthResponse, RootsResponse } from '../contracts/api.ts'
import type { ResolvedTarget } from './resolve-target.ts'
import { dirname, isAbsolute, relative } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { ROUTES } from '../contracts/api.ts'

const HEALTH_TIMEOUT_MS = 500
const ROOTS_TIMEOUT_MS = 2000
const STARTUP_TIMEOUT_MS = 15_000
const POLL_INTERVAL_MS = 150

export async function checkHealth(port: number, timeoutMs = HEALTH_TIMEOUT_MS): Promise<boolean> {
  try {
    const response = await fetch(`http://127.0.0.1:${port}${ROUTES.health}`, {
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok)
      return false
    const body = await response.json() as Partial<HealthResponse>
    return body.status === 'ok'
  }
  catch {
    return false
  }
}

export async function fetchRoots(port: number, token: string, timeoutMs = ROOTS_TIMEOUT_MS): Promise<string[]> {
  const response = await fetch(`http://127.0.0.1:${port}${ROUTES.roots}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (response.status === 401)
    throw new Error(`Server on port ${port} rejected the token. Verify ~/.config/json-grove/token or JGROVE_TOKEN.`)
  if (!response.ok)
    throw new Error(`Failed to read allowed roots from server on port ${port} (HTTP ${response.status}).`)
  const body = await response.json() as RootsResponse
  return body.roots
}

export async function waitForHealth(port: number, timeoutMs = STARTUP_TIMEOUT_MS): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await checkHealth(port, HEALTH_TIMEOUT_MS))
      return
    await sleep(POLL_INTERVAL_MS)
  }
  throw new Error(`Timed out waiting for json-grove server on port ${port}.`)
}

export function isPathInsideRoots(targetPath: string, roots: readonly string[]): boolean {
  return roots.some((root) => {
    const rel = relative(root, targetPath)
    return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
  })
}

export function assertTargetInsideRoots(target: ResolvedTarget, roots: readonly string[]): void {
  if (isPathInsideRoots(target.path, roots))
    return
  const suggestedRoot = target.kind === 'file'
    ? dirname(target.path)
    : target.path
  throw new Error(
    `Target "${target.path}" is outside the running server's allowed roots (${roots.join(', ')}). `
    + `Restart the server with a wider JGROVE_ROOTS (for example, JGROVE_ROOTS="${suggestedRoot}") or start a local instance on another port with --local --port <n>.`,
  )
}
