export const API_PREFIX = '/api'
export const WS_PATH = '/ws'
export const WS_PROTOCOL = 'jgrove'
export const WS_TOKEN_PROTOCOL_PREFIX = 'token.'
export const SUPPORTED_EXTENSIONS = ['.json', '.jsonl'] as const

export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number]

export const ROUTES = {
  health: `${API_PREFIX}/health`,
  roots: `${API_PREFIX}/roots`,
  directory: `${API_PREFIX}/directory`,
  file: `${API_PREFIX}/file`,
} as const

export interface HealthResponse {
  status: 'ok'
  version: string
}

export interface RootsResponse {
  roots: string[]
}

export interface DirectoryEntry {
  name: string
  path: string
  kind: 'file' | 'directory'
  size?: number
}

export interface DirectoryResponse {
  path: string
  entries: DirectoryEntry[]
}

export interface FileResponse {
  path: string
  content: string
  size: number
  hash: string
  modifiedAt: number
}

export interface SaveFileRequest {
  path: string
  content: string
  baseHash: string
}

export interface SaveFileResponse {
  hash: string
  modifiedAt: number
}
