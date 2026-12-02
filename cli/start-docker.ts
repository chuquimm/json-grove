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

export function resolveComposeFile(fromUrl: string = import.meta.url): string {
  for (const candidate of COMPOSE_CANDIDATES) {
    const candidatePath = fileURLToPath(new URL(candidate, fromUrl))
    if (existsSync(candidatePath))
      return candidatePath
  }
  throw new Error('Could not locate compose.yaml for json-grove.')
}

export function resolveDockerRoots(env: NodeJS.ProcessEnv = process.env): string {
  if (env.JGROVE_ROOTS)
    return env.JGROVE_ROOTS
  const home = env.HOME || homedir()
  const devDir = join(home, 'dev')
  try {
    if (statSync(devDir).isDirectory())
      return realpathSync(devDir)
  }
  catch {}
  return realpathSync(home)
}

export async function startDockerServer({ port, token, env = process.env }: StartDockerOptions): Promise<void> {
  const composeFile = resolveComposeFile()
  const roots = resolveDockerRoots(env)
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
