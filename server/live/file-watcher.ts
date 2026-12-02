export interface FileWatcher {
  track: (path: string) => void
  close: () => Promise<void>
}

export function createNoopWatcher(): FileWatcher {
  return {
    track: () => {},
    close: async () => {},
  }
}
