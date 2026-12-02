import type { ResolvedTarget } from './resolve-target.ts'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

export interface StartLocalOptions {
  port: number
  token: string
  target: ResolvedTarget
  env?: NodeJS.ProcessEnv
}

export function resolveServerEntry(fromUrl: string = import.meta.url): string {
  const candidates = fromUrl.endsWith('.ts')
    ? ['../server/main.ts', '../dist/server/main.js']
    : ['../server/main.js', '../../dist/server/main.js']

  for (const candidate of candidates) {
    const candidatePath = fileURLToPath(new URL(candidate, fromUrl))
    if (existsSync(candidatePath))
      return candidatePath
  }
  throw new Error('Could not locate json-grove server entry point.')
}

function resolveWebDirForSource(entryPath: string): string | undefined {
  if (!entryPath.endsWith('.ts'))
    return undefined
  // Source server defaults webDir to server/../web; reuse dist/web when built.
  const builtWebDir = resolve(dirname(entryPath), '../dist/web')
  return existsSync(builtWebDir)
    ? builtWebDir
    : undefined
}

export function startLocalServer({ port, token, target, env = process.env }: StartLocalOptions): void {
  const entry = resolveServerEntry()
  const root = target.kind === 'file'
    ? dirname(target.path)
    : target.path
  const webDir = env.JGROVE_WEB_DIR ?? resolveWebDirForSource(entry)

  const child = spawn(process.execPath, [entry], {
    detached: true,
    stdio: 'ignore',
    env: {
      ...env,
      JGROVE_HOST: '127.0.0.1',
      JGROVE_PORT: String(port),
      JGROVE_TOKEN: token,
      JGROVE_ROOTS: root,
      ...(webDir
        ? { JGROVE_WEB_DIR: webDir }
        : {}),
    },
  })
  child.unref()
}
