export const JSON_TYPES = [
  'string',
  'number',
  'boolean',
  'null',
  'object',
  'array',
] as const

export type JsonType = (typeof JSON_TYPES)[number]

export type TypeCounts = Record<JsonType, number>

export type PrimitiveExample = string | number | boolean

export interface NumberStats {
  min: number
  max: number
}

export interface StringStats {
  minLength: number
  maxLength: number
}

export interface FieldFlags {
  mixedTypes: boolean
  optional: boolean
  alwaysNull: boolean
}

export interface FieldProfile {
  path: string
  jsonPath: string
  types: TypeCounts
  present: number
  parentCount: number
  nullCount: number
  examples: PrimitiveExample[]
  distinct: number | '1000+'
  number: NumberStats | null
  string: StringStats | null
  flags: FieldFlags
}

export interface ProfileSummary {
  recordCount: number | null
  maxDepth: number
  totalFieldPaths: number
  issueCount: number
  depthTruncated: boolean
}

export interface Profile {
  summary: ProfileSummary
  fields: FieldProfile[]
}

export type ProfileSortOption = 'issues' | 'path' | 'presence'

export interface ProfileWorkerRequest {
  requestId: number
  content: string
  isJsonl: boolean
}

export type ProfileWorkerResponse
  = | { requestId: number, status: 'ready', profile: Profile }
    | { requestId: number, status: 'invalid' }

export const MAX_PROFILE_DEPTH = 64
export const MAX_DISTINCT_COUNT = 1000
export const MAX_EXAMPLES = 3
export const MAX_EXAMPLE_LENGTH = 80
