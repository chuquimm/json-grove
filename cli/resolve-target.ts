import { realpath, stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { SUPPORTED_EXTENSIONS } from '../contracts/api.ts'

export interface ResolvedTarget {
  kind: 'file' | 'directory'
  path: string
}

export async function resolveTarget(inputPath: string): Promise<ResolvedTarget> {
  let real: string
  try {
    real = await realpath(inputPath)
  }
  catch {
    throw new Error(`Path does not exist or cannot be accessed: ${inputPath}`)
  }

  const info = await stat(real)
  if (info.isDirectory())
    return { kind: 'directory', path: real }

  if (info.isFile()) {
    const extension = extname(real).toLowerCase()
    if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(extension))
      throw new Error(`Unsupported file type: ${real}. Expected a directory or a ${SUPPORTED_EXTENSIONS.join('/')} file.`)
    return { kind: 'file', path: real }
  }

  throw new Error(`Unsupported target: ${real}. Expected a directory or a ${SUPPORTED_EXTENSIONS.join('/')} file.`)
}
