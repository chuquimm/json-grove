import type { ResolvedTarget } from './resolve-target.ts'
import { DIRECTORY_FRAGMENT_KEY, FILE_FRAGMENT_KEY, TOKEN_FRAGMENT_KEY } from '../contracts/query.ts'

export interface LaunchUrlOptions {
  port: number
  token: string
  target: ResolvedTarget
}

export function buildLaunchUrl({ port, token, target }: LaunchUrlOptions): string {
  const params = new URLSearchParams()
  params.set(TOKEN_FRAGMENT_KEY, token)
  params.set(target.kind === 'file'
    ? FILE_FRAGMENT_KEY
    : DIRECTORY_FRAGMENT_KEY, target.path)
  return `http://localhost:${port}/#${params.toString()}`
}
