export type ServerEvent
  = | { type: 'file:changed', path: string, hash: string, modifiedAt: number }
    | { type: 'file:removed', path: string }
