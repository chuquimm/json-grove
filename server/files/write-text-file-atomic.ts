import { randomBytes } from 'node:crypto'
import { chmod, copyFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

export async function writeTextFileAtomic(path: string, content: string): Promise<number> {
  const { mode } = await stat(path)
  const temporary = join(dirname(path), `.${basename(path)}.${randomBytes(6).toString('hex')}.tmp`)
  await copyFile(path, `${path}.bak`)
  try {
    await writeFile(temporary, content, { encoding: 'utf8', flush: true })
    await chmod(temporary, mode)
    await rename(temporary, path)
  }
  catch (error) {
    await rm(temporary, { force: true })
    throw error
  }
  return (await stat(path)).mtimeMs
}
