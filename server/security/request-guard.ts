import type { MiddlewareHandler } from 'hono'
import { AppError } from '../errors.ts'
import { buildAllowedHosts, buildAllowedOrigins, isAllowedRequest } from './allowed-hosts.ts'

export function requestGuard(ports: number[]): MiddlewareHandler {
  const hosts = buildAllowedHosts(ports)
  const origins = buildAllowedOrigins(ports)
  return async (c, next) => {
    const verdict = isAllowedRequest({
      host: c.req.header('host'),
      origin: c.req.header('origin'),
    }, hosts, origins)
    if (verdict !== 'ok')
      throw new AppError(verdict)
    await next()
  }
}
