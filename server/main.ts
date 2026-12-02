import type { Server } from 'node:http'
import process from 'node:process'
import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { loadConfig } from './config.ts'
import { createChokidarWatcher } from './live/chokidar-watcher.ts'
import { createEventHub } from './live/event-hub.ts'
import { attachSocketServer } from './live/socket-server.ts'
import { readPackageVersion } from './package-version.ts'

const config = loadConfig()
const hub = createEventHub()
const watcher = createChokidarWatcher(config, hub)
const app = createApp({
  config,
  watcher,
  version: readPackageVersion(),
})

const server = serve({ fetch: app.fetch, hostname: config.host, port: config.port }, () => {
  process.stdout.write(`json-grove listening on http://localhost:${config.port}/#token=${config.token}\n`)
}) as Server

attachSocketServer(server, config, hub)

function shutdown(): void {
  void watcher.close().finally(() => server.close(() => process.exit(0)))
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
