import { readSessionToken } from '../session/session.ts'
import { ApiError, toErrorCode } from './api-error.ts'

export async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('authorization', `Bearer ${readSessionToken() ?? ''}`)
  if (init.body)
    headers.set('content-type', 'application/json')
  const response = await fetch(path, { ...init, headers }).catch(() => {
    throw new ApiError('network')
  })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok)
    throw new ApiError(toErrorCode(body))
  return body as T
}
