import { DIRECTORY_FRAGMENT_KEY, FILE_FRAGMENT_KEY, TOKEN_FRAGMENT_KEY } from '#contracts/query.ts'

export interface LaunchFragment {
  token: string | null
  file: string | null
  directory: string | null
}

export function readLaunchFragment(hash: string): LaunchFragment {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  return {
    token: params.get(TOKEN_FRAGMENT_KEY),
    file: params.get(FILE_FRAGMENT_KEY),
    directory: params.get(DIRECTORY_FRAGMENT_KEY),
  }
}
