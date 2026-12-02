import type { ServerConfig } from '../config.ts'
import type { EventHub } from './event-hub.ts'
import type { FileWatcher } from './file-watcher.ts'
import { readFile, stat } from 'node:fs/promises'
import { watch } from 'chokidar'
import { hashContent } from '../files/hash-content.ts'

export const MAX_TRACKED_FILES = 50
const POLL_INTERVAL_MS = 500
const WRITE_STABILITY_MS = 150
const WRITE_POLL_MS = 50

export function createChokidarWatcher(
  config: ServerConfig,
  hub: EventHub,
  maxTracked = MAX_TRACKED_FILES,
): FileWatcher {
  const tracked = new Set<string>()
  let closed = false

  const watcher = watch([], {
    ignoreInitial: true,
    usePolling: config.poll,
    interval: POLL_INTERVAL_MS,
    awaitWriteFinish: {
      stabilityThreshold: WRITE_STABILITY_MS,
      pollInterval: WRITE_POLL_MS,
    },
  })

  async function publishChange(path: string): Promise<void> {
    if (closed || !tracked.has(path))
      return
    try {
      const info = await stat(path)
      if (!info.isFile() || info.size > config.maxBytes)
        return
      const content = await readFile(path, 'utf8')
      if (closed || !tracked.has(path))
        return
      hub.publish({
        type: 'file:changed',
        path,
        hash: hashContent(content),
        modifiedAt: info.mtimeMs,
      })
    }
    catch {
      // Transient read errors (e.g. file vanished mid-write) are ignored; unlink will notify removal.
    }
  }

  watcher.on('change', (path) => {
    void publishChange(path)
  })
  watcher.on('add', (path) => {
    void publishChange(path)
  })
  watcher.on('unlink', (path) => {
    if (!closed && tracked.has(path))
      hub.publish({ type: 'file:removed', path })
  })
  watcher.on('error', () => {})

  return {
    track(path: string) {
      if (closed)
        return
      if (tracked.has(path)) {
        tracked.delete(path)
        tracked.add(path)
        return
      }
      if (tracked.size >= maxTracked) {
        const oldest = tracked.values().next().value
        if (oldest !== undefined) {
          tracked.delete(oldest)
          void watcher.unwatch(oldest)
        }
      }
      tracked.add(path)
      watcher.add(path)
    },
    async close() {
      closed = true
      tracked.clear()
      await watcher.close()
    },
  }
}
