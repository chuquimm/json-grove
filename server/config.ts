import { realpathSync } from 'node:fs'
import { delimiter, resolve } from 'node:path'
import process from 'node:process'
import { createToken } from './security/token.ts'

export interface ServerConfig {
  host: string
  port: number
  allowedPorts: number[]
  roots: string[]
  token: string
  maxBytes: number
  poll: boolean
  webDir: string
}

const DEFAULT_PORT = 47615
const DEFAULT_MAX_BYTES = 50 * 1024 * 1024

function parsePorts(value: string | undefined): number[] {
  return (value ?? '').split(',').map(Number).filter(port => Number.isInteger(port) && port > 0)
}

function parseRoots(value: string | undefined): string[] {
  const roots = (value ?? process.cwd()).split(delimiter).filter(Boolean)
  return roots.map(root => realpathSync(resolve(root)))
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const port = Number(env.JGROVE_PORT ?? DEFAULT_PORT)
  return {
    host: env.JGROVE_HOST ?? '127.0.0.1',
    port,
    allowedPorts: [
      port,
      ...parsePorts(env.JGROVE_EXTRA_PORTS),
    ],
    roots: parseRoots(env.JGROVE_ROOTS),
    token: env.JGROVE_TOKEN || createToken(),
    maxBytes: Number(env.JGROVE_MAX_BYTES ?? DEFAULT_MAX_BYTES),
    poll: env.JGROVE_POLL === '1',
    webDir: env.JGROVE_WEB_DIR ?? resolve(import.meta.dirname, '../web'),
  }
}
