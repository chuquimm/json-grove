import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { resolveTarget } from './resolve-target.ts'

const tempDirs: string[] = []

async function createTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'jgrove-target-'))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })))
})

describe('resolveTarget', () => {
  it('resolves an existing directory through realpath', async () => {
    const dir = await createTempDir()
    const nested = join(dir, 'nested')
    const link = join(dir, 'link')
    await mkdir(nested)
    await symlink(nested, link)

    const target = await resolveTarget(link)

    expect(target.kind).toBe('directory')
    expect(target.path).toBe((await resolveTarget(nested)).path)
  })

  it('resolves .json and .jsonl files (case-insensitive)', async () => {
    const dir = await createTempDir()
    const jsonFile = join(dir, 'data.json')
    const jsonlFile = join(dir, 'events.JSONL')
    await writeFile(jsonFile, '{}')
    await writeFile(jsonlFile, '{}\n')

    const first = await resolveTarget(jsonFile)
    const second = await resolveTarget(jsonlFile)

    expect(first.kind).toBe('file')
    expect(first.path.endsWith('/data.json')).toBe(true)
    expect(second.kind).toBe('file')
    expect(second.path.endsWith('/events.JSONL')).toBe(true)
  })

  it('rejects unsupported file extensions', async () => {
    const dir = await createTempDir()
    const textFile = join(dir, 'notes.txt')
    await writeFile(textFile, 'hello')

    await expect(resolveTarget(textFile)).rejects.toThrow(/\.json/)
  })

  it('rejects missing paths', async () => {
    const dir = await createTempDir()

    await expect(resolveTarget(join(dir, 'missing.json'))).rejects.toThrow(/exist|not found|access/i)
  })
})
