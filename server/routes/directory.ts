import type { DirectoryEntry, DirectoryResponse } from '../../contracts/api.ts'
import type { ServerConfig } from '../config.ts'
import { readdir, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { Hono } from 'hono'
import { SUPPORTED_EXTENSIONS } from '../../contracts/api.ts'
import { QUERY } from '../../contracts/query.ts'
import { AppError } from '../errors.ts'
import { resolveInsideRoots } from '../files/resolve-inside-roots.ts'

const IGNORED_DIRECTORIES = new Set(['node_modules'])

function isVisible(name: string): boolean {
  return !name.startsWith('.') && !IGNORED_DIRECTORIES.has(name)
}

function isSupported(name: string): boolean {
  return (SUPPORTED_EXTENSIONS as readonly string[]).includes(extname(name).toLowerCase())
}

async function listEntries(path: string): Promise<DirectoryEntry[]> {
  const dirents = await readdir(path, { withFileTypes: true })
  const entries = await Promise.all(dirents.filter(dirent => isVisible(dirent.name)).map(async (dirent): Promise<DirectoryEntry | undefined> => {
    const entryPath = join(path, dirent.name)
    if (dirent.isDirectory())
      return { name: dirent.name, path: entryPath, kind: 'directory' }
    if (dirent.isFile() && isSupported(dirent.name)) {
      return {
        name: dirent.name,
        path: entryPath,
        kind: 'file',
        size: (await stat(entryPath)).size,
      }
    }
    return undefined
  }))
  return entries
    .filter(entry => entry !== undefined)
    .sort((a, b) => a.kind === b.kind
      ? a.name.localeCompare(b.name)
      : a.kind === 'directory'
        ? -1
        : 1)
}

export function directoryRoute(config: ServerConfig): Hono {
  return new Hono().get('/', async (c) => {
    const path = await resolveInsideRoots(c.req.query(QUERY.path), config.roots)
    if (!(await stat(path)).isDirectory())
      throw new AppError('bad_request')
    return c.json<DirectoryResponse>({ path, entries: await listEntries(path) })
  })
}
