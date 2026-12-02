import type { MiddlewareHandler } from 'hono'
import { AppError } from '../errors.ts'
import { tokensMatch } from './token.ts'

const BEARER_PREFIX = 'Bearer '

export function authGuard(token: string): MiddlewareHandler {
  return async (c, next) => {
    const header = c.req.header('authorization')
    const received = header?.startsWith(BEARER_PREFIX)
      ? header.slice(BEARER_PREFIX.length)
      : undefined
    if (!tokensMatch(token, received))
      throw new AppError('unauthorized')
    await next()
  }
}
