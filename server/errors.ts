import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { ErrorCode } from '../contracts/errors.ts'

const STATUS_BY_CODE: Record<ErrorCode, ContentfulStatusCode> = {
  bad_request: 400,
  unauthorized: 401,
  forbidden_host: 403,
  forbidden_origin: 403,
  outside_root: 403,
  not_found: 404,
  unsupported_type: 415,
  too_large: 413,
  invalid_json: 422,
  conflict: 409,
  internal: 500,
}

export class AppError extends Error {
  readonly code: ErrorCode

  constructor(code: ErrorCode) {
    super(code)
    this.code = code
  }

  get status(): ContentfulStatusCode {
    return STATUS_BY_CODE[this.code]
  }
}
