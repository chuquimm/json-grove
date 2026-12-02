import type { RootsResponse } from '../../contracts/api.ts'
import { Hono } from 'hono'

export function rootsRoute(roots: string[]): Hono {
  return new Hono().get('/', c => c.json<RootsResponse>({ roots }))
}
