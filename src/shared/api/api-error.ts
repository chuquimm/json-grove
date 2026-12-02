import type { ErrorCode } from '#contracts/errors.ts'
import { ERROR_CODES } from '#contracts/errors.ts'

export type ClientErrorCode = ErrorCode | 'network'

export class ApiError extends Error {
  readonly code: ClientErrorCode

  constructor(code: ClientErrorCode) {
    super(code)
    this.code = code
  }
}

export function toErrorCode(value: unknown): ErrorCode {
  const code = (value as { error?: unknown } | null)?.error
  return (ERROR_CODES as readonly unknown[]).includes(code)
    ? code as ErrorCode
    : 'internal'
}
