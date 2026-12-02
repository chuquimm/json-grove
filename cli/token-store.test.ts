import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { afterEach, describe, expect, it } from 'vitest'
import { loadOrCreateToken } from './token-store.ts'

const tempDirs: string[] = []

async function createTempHome(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'jgrove-home-'))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })))
})

describe('loadOrCreateToken', () => {
  it('creates a base64url token with 0700 directory and 0600 file modes', async () => {
    const home = await createTempHome()

    const token = await loadOrCreateToken(home)

    const dirPath = join(home, '.config', 'json-grove')
    const filePath = join(dirPath, 'token')
    const dirStat = await stat(dirPath)
    const fileStat = await stat(filePath)
    const stored = (await readFile(filePath, 'utf8')).trim()

    expect(token).toMatch(/^[\w-]{43}$/)
    expect(stored).toBe(token)
    expect(dirStat.mode & 0o777).toBe(0o700)
    expect(fileStat.mode & 0o777).toBe(0o600)
  })

  it('reuses an existing token from the config file', async () => {
    const home = await createTempHome()

    const first = await loadOrCreateToken(home)
    const second = await loadOrCreateToken(home)

    expect(second).toBe(first)
  })

  it('respects process.env.HOME when no homeDir argument is given', async () => {
    const home = await createTempHome()
    const previousHome = process.env.HOME
    process.env.HOME = home

    try {
      const token = await loadOrCreateToken()
      const stored = (await readFile(join(home, '.config', 'json-grove', 'token'), 'utf8')).trim()
      expect(stored).toBe(token)
    }
    finally {
      if (previousHome === undefined)
        delete process.env.HOME
      else
        process.env.HOME = previousHome
    }
  })
})
