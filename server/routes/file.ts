import type { FileResponse, SaveFileRequest, SaveFileResponse } from '../../contracts/api.ts'
import type { ServerConfig } from '../config.ts'
import type { FileWatcher } from '../live/file-watcher.ts'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { QUERY } from '../../contracts/query.ts'
import { AppError } from '../errors.ts'
import { hashContent } from '../files/hash-content.ts'
import { readTextFile } from '../files/read-text-file.ts'
import { assertSupportedFile, resolveInsideRoots } from '../files/resolve-inside-roots.ts'
import { validateContent } from '../files/validate-content.ts'
import { writeTextFileAtomic } from '../files/write-text-file-atomic.ts'

const BODY_OVERHEAD_BYTES = 64 * 1024

function parseSaveRequest(body: unknown): SaveFileRequest {
  const candidate = body as Partial<SaveFileRequest> | null
  if (typeof candidate?.path !== 'string' || typeof candidate.content !== 'string' || typeof candidate.baseHash !== 'string')
    throw new AppError('bad_request')
  return { path: candidate.path, content: candidate.content, baseHash: candidate.baseHash }
}

async function resolveFile(requested: string | undefined, config: ServerConfig): Promise<string> {
  const path = await resolveInsideRoots(requested, config.roots)
  assertSupportedFile(path)
  return path
}

export function fileRoute(config: ServerConfig, watcher: FileWatcher): Hono {
  return new Hono()
    .get('/', async (c) => {
      const path = await resolveFile(c.req.query(QUERY.path), config)
      const file = await readTextFile(path, config.maxBytes)
      watcher.track(path)
      return c.json<FileResponse>(file)
    })
    .put('/', bodyLimit({
      maxSize: config.maxBytes + BODY_OVERHEAD_BYTES,
      onError: () => { throw new AppError('too_large') },
    }), async (c) => {
      if (!c.req.header('content-type')?.startsWith('application/json'))
        throw new AppError('bad_request')
      const request = parseSaveRequest(await c.req.json().catch(() => null))
      const path = await resolveFile(request.path, config)
      const current = await readTextFile(path, config.maxBytes)
      if (current.hash !== request.baseHash)
        throw new AppError('conflict')
      validateContent(path, request.content)
      const modifiedAt = await writeTextFileAtomic(path, request.content)
      return c.json<SaveFileResponse>({
        hash: hashContent(request.content),
        modifiedAt,
      })
    })
}
