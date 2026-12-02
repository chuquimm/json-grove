import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { resolveDockerRoots } from './start-docker.ts'

const tempDirs: string[] = []

async function createTempHome(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'jgrove-docker-'))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })))
})

describe('resolveDockerRoots', () => {
  it('prefers explicit JGROVE_ROOTS from env', async () => {
    const home = await createTempHome()
    expect(resolveDockerRoots({ HOME: home, JGROVE_ROOTS: '/custom/root' })).toBe('/custom/root')
  })

  it('defaults to $HOME/dev when that directory exists', async () => {
    const home = await createTempHome()
    const devDir = join(home, 'dev')
    await mkdir(devDir)

    expect(resolveDockerRoots({ HOME: home })).toBe(await realpath(devDir))
  })

  it('falls back to $HOME when $HOME/dev does not exist', async () => {
    const home = await createTempHome()

    expect(resolveDockerRoots({ HOME: home })).toBe(await realpath(home))
  })
})
