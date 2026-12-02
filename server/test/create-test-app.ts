import type { ServerConfig } from '../config.ts'
import { mkdtemp, realpath, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../app.ts'
import { createNoopWatcher } from '../live/file-watcher.ts'

export const TEST_PORT = 47615
export const TEST_TOKEN = 'test-token-value'

export async function createTestApp() {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'jgrove-')))
  const outside = await realpath(await mkdtemp(join(tmpdir(), 'jgrove-outside-')))
  await writeFile(join(root, 'data.json'), '{"name":"grove","big":12345678901234567890}')
  await writeFile(join(outside, 'secret.json'), '{"secret":true}')
  const config: ServerConfig = {
    host: '127.0.0.1',
    port: TEST_PORT,
    allowedPorts: [TEST_PORT],
    roots: [root],
    token: TEST_TOKEN,
    maxBytes: 1024,
    poll: false,
    webDir: join(root, 'missing-web'),
  }
  const app = createApp({
    config,
    watcher: createNoopWatcher(),
    version: '0.0.0-test',
  })
  const request = (path: string, init: RequestInit & { headers?: Record<string, string> } = {}) => app.request(path, {
    ...init,
    headers: { host: `localhost:${TEST_PORT}`, authorization: `Bearer ${TEST_TOKEN}`, ...init.headers },
  })
  return { app, root, outside, request }
}
