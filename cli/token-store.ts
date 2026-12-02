import { randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

const CONFIG_DIR_PARTS = ['.config', 'json-grove'] as const
const TOKEN_FILENAME = 'token'
const DIR_MODE = 0o700
const FILE_MODE = 0o600

export function getTokenFilePath(homeDir?: string): string {
  const home = homeDir ?? process.env.HOME ?? homedir()
  return join(home, ...CONFIG_DIR_PARTS, TOKEN_FILENAME)
}

export async function loadOrCreateToken(homeDir?: string): Promise<string> {
  const home = homeDir ?? process.env.HOME ?? homedir()
  const dirPath = join(home, ...CONFIG_DIR_PARTS)
  const filePath = join(dirPath, TOKEN_FILENAME)

  try {
    const existing = (await readFile(filePath, 'utf8')).trim()
    if (existing.length > 0)
      return existing
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT')
      throw error
  }

  await mkdir(dirPath, { recursive: true, mode: DIR_MODE })
  await chmod(dirPath, DIR_MODE)

  const token = randomBytes(32).toString('base64url')
  await writeFile(filePath, `${token}\n`, { mode: FILE_MODE })
  await chmod(filePath, FILE_MODE)

  return token
}
