import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const CANDIDATES = ['../package.json', '../../package.json']

export function readPackageVersion(): string {
  for (const candidate of CANDIDATES) {
    try {
      const manifest = JSON.parse(readFileSync(resolve(import.meta.dirname, candidate), 'utf8')) as { name?: string, version?: string }
      if (manifest.name === 'json-grove' && manifest.version)
        return manifest.version
    }
    catch {}
  }
  return '0.0.0'
}
