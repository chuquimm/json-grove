export const ERROR_CODES = [
  'bad_request',
  'unauthorized',
  'forbidden_host',
  'forbidden_origin',
  'outside_root',
  'not_found',
  'unsupported_type',
  'too_large',
  'invalid_json',
  'conflict',
  'internal',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

export interface ErrorResponse {
  error: ErrorCode
}
