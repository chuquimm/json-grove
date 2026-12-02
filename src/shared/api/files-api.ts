import type { DirectoryResponse, FileResponse, RootsResponse, SaveFileRequest, SaveFileResponse } from '#contracts/api.ts'
import { ROUTES } from '#contracts/api.ts'
import { QUERY } from '#contracts/query.ts'
import { requestJson } from './http-client.ts'

const withPath = (route: string, path: string) => `${route}?${new URLSearchParams({ [QUERY.path]: path })}`

export const filesApi = {
  roots: () => requestJson<RootsResponse>(ROUTES.roots),
  directory: (path: string) => requestJson<DirectoryResponse>(withPath(ROUTES.directory, path)),
  read: (path: string) => requestJson<FileResponse>(withPath(ROUTES.file, path)),
  save: (request: SaveFileRequest) => requestJson<SaveFileResponse>(ROUTES.file, {
    method: 'PUT',
    body: JSON.stringify(request),
  }),
}
