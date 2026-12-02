import type { FileResponse } from '../../contracts/api.ts'
import { readFile, stat } from 'node:fs/promises'
import { AppError } from '../errors.ts'
import { hashContent } from './hash-content.ts'

export async function readTextFile(path: string, maxBytes: number): Promise<FileResponse> {
  const info = await stat(path)
  if (!info.isFile())
    throw new AppError('unsupported_type')
  if (info.size > maxBytes)
    throw new AppError('too_large')
  const content = await readFile(path, 'utf8')
  return {
    path,
    content,
    size: info.size,
    hash: hashContent(content),
    modifiedAt: info.mtimeMs,
  }
}
