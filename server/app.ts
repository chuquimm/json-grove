import type { ErrorResponse } from '../contracts/errors.ts'
import type { ServerConfig } from './config.ts'
import type { FileWatcher } from './live/file-watcher.ts'
import { existsSync } from 'node:fs'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { API_PREFIX, ROUTES } from '../contracts/api.ts'
import { AppError } from './errors.ts'
import { directoryRoute } from './routes/directory.ts'
import { fileRoute } from './routes/file.ts'
import { healthRoute } from './routes/health.ts'
import { rootsRoute } from './routes/roots.ts'
import { authGuard } from './security/auth-guard.ts'
import { requestGuard } from './security/request-guard.ts'
import { securityHeaders } from './security/security-headers.ts'

export interface AppDependencies {
  config: ServerConfig
  watcher: FileWatcher
  version: string
}

export function createApp({ config, watcher, version }: AppDependencies): Hono {
  const app = new Hono()

  app.use(securityHeaders())
  app.use(requestGuard(config.allowedPorts))
  app.route(ROUTES.health, healthRoute(version))
  app.use(`${API_PREFIX}/*`, authGuard(config.token))
  app.route(ROUTES.roots, rootsRoute(config.roots))
  app.route(ROUTES.directory, directoryRoute(config))
  app.route(ROUTES.file, fileRoute(config, watcher))
  app.all(`${API_PREFIX}/*`, () => {
    throw new AppError('not_found')
  })

  if (existsSync(config.webDir)) {
    app.use('/*', serveStatic({ root: config.webDir }))
    app.get('/*', serveStatic({ root: config.webDir, path: 'index.html' }))
  }

  app.onError((error, c) => {
    const appError = error instanceof AppError
      ? error
      : new AppError('internal')
    if (appError.code === 'internal')
      console.error(error)
    return c.json<ErrorResponse>({ error: appError.code }, appError.status)
  })

  return app
}
