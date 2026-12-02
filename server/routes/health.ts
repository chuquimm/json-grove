import type { HealthResponse } from '../../contracts/api.ts'
import { Hono } from 'hono'

export function healthRoute(version: string): Hono {
  return new Hono().get('/', c => c.json<HealthResponse>({ status: 'ok', version }))
}
