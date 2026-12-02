import { execFile } from 'node:child_process'
import { existsSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const COMPOSE_CANDIDATES = ['../compose.yaml', '../../compose.yaml'] as const
const DOCKER_CHECK_TIMEOUT_MS = 3000

export interface StartDockerOptions {
  composeFile: string
  fallbackRoot: string
  port: number
  token: string
  env?: NodeJS.ProcessEnv
}

export async function isDockerAvailable(): Promise<boolean> {
  try {
    await execFileAsync('docker', ['compose', 'version'], { timeout: DOCKER_CHECK_TIMEOUT_MS })
    return true
  }
  catch {
    return false
  }
}

export function findComposeFile(fromUrl: string = import.meta.url): string | undefined {
  return COMPOSE_CANDIDATES
    .map(candidate => fileURLToPath(new URL(candidate, fromUrl)))
    .find(candidatePath => existsSync(candidatePath))
}

export function resolveDockerRoots(fallback: string, env: NodeJS.ProcessEnv = process.env): string {
  if (env.JGROVE_ROOTS)
    return env.JGROVE_ROOTS
  const home = env.HOME || homedir()
  const devDir = join(home, 'dev')
  try {
    if (statSync(devDir).isDirectory())
      return realpathSync(devDir)
  }
  catch {}
  return fallback
}

export async function startDockerServer({ composeFile, fallbackRoot, port, token, env = process.env }: StartDockerOptions): Promise<void> {
  const roots = resolveDockerRoots(fallbackRoot, env)
  await execFileAsync(
    'docker',
    [
      'compose',
      '-f',
      composeFile,
      'up',
      '-d',
    ],
    {
      env: {
        ...env,
        JGROVE_TOKEN: token,
        JGROVE_PORT: String(port),
        JGROVE_ROOTS: roots,
      },
    },
  )
}
