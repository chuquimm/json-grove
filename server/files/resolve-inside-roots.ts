import { realpath } from 'node:fs/promises'
import { extname, isAbsolute, relative, resolve } from 'node:path'
import { SUPPORTED_EXTENSIONS } from '../../contracts/api.ts'
import { AppError } from '../errors.ts'

function isInside(root: string, target: string): boolean {
  const path = relative(root, target)
  return path === '' || (!path.startsWith('..') && !isAbsolute(path))
}

async function realpathOrNotFound(path: string): Promise<string> {
  try {
    return await realpath(path)
  }
  catch {
    throw new AppError('not_found')
  }
}

export async function resolveInsideRoots(requested: string | undefined, roots: string[]): Promise<string> {
  if (!requested || requested.includes('\0') || !isAbsolute(requested))
    throw new AppError('bad_request')
  const lexical = resolve(requested)
  if (!roots.some(root => isInside(root, lexical)))
    throw new AppError('outside_root')
  const real = await realpathOrNotFound(lexical)
  if (!roots.some(root => isInside(root, real)))
    throw new AppError('outside_root')
  return real
}

export function assertSupportedFile(path: string): void {
  const extension = extname(path).toLowerCase()
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(extension))
    throw new AppError('unsupported_type')
}
