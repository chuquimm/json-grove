import { readLaunchFragment } from './read-launch-fragment.ts'

const TOKEN_STORAGE_KEY = 'jgrove.token'

export interface Session {
  token: string | null
  initialFile: string | null
  initialDirectory: string | null
}

let current: Session = { token: null, initialFile: null, initialDirectory: null }

export function startSession(): Session {
  const fragment = readLaunchFragment(window.location.hash)
  if (fragment.token)
    sessionStorage.setItem(TOKEN_STORAGE_KEY, fragment.token)
  if (window.location.hash)
    history.replaceState(null, '', window.location.pathname + window.location.search)
  current = {
    token: sessionStorage.getItem(TOKEN_STORAGE_KEY),
    initialFile: fragment.file,
    initialDirectory: fragment.directory,
  }
  return current
}

export function readSession(): Session {
  return current
}

export function readSessionToken(): string | null {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY)
}
