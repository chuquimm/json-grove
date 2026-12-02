import type { ServerEvent } from '../../contracts/events.ts'
import type { ServerConfig } from '../config.ts'
import { mkdtemp, realpath, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { hashContent } from '../files/hash-content.ts'
import { createChokidarWatcher, MAX_TRACKED_FILES } from './chokidar-watcher.ts'
import { createEventHub } from './event-hub.ts'

function createConfig(root: string, overrides: Partial<ServerConfig> = {}): ServerConfig {
  return {
    host: '127.0.0.1',
    port: 47615,
    allowedPorts: [47615],
    roots: [root],
    token: 'test-token',
    maxBytes: 1024 * 1024,
    poll: false,
    webDir: join(root, 'web'),
    ...overrides,
  }
}

function waitForEvent(
  hub: ReturnType<typeof createEventHub>,
  predicate: (event: ServerEvent) => boolean,
  timeoutMs = 5000,
): Promise<ServerEvent> {
  return new Promise((resolve, reject) => {
    let unsubscribe = () => {}
    const timer = setTimeout(() => {
      unsubscribe()
      reject(new Error(`Timed out waiting for event after ${timeoutMs}ms`))
    }, timeoutMs)
    unsubscribe = hub.subscribe((event) => {
      if (!predicate(event))
        return
      clearTimeout(timer)
      unsubscribe()
      resolve(event)
    })
  })
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

describe('createChokidarWatcher', () => {
  const cleanups: Array<() => Promise<void>> = []

  afterEach(async () => {
    while (cleanups.length > 0)
      await cleanups.pop()!()
  })

  async function setup(overrides: Partial<ServerConfig> = {}, maxTracked?: number) {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'jgrove-watch-')))
    const hub = createEventHub()
    const watcher = createChokidarWatcher(createConfig(root, overrides), hub, maxTracked)
    cleanups.push(async () => {
      await watcher.close()
      await rm(root, { recursive: true, force: true })
    })
    return { root, hub, watcher }
  }

  it('defaults the tracked file cap to 50', () => {
    expect(MAX_TRACKED_FILES).toBe(50)
  })

  it('publishes file:changed with sha256 hash when a tracked file is modified', async () => {
    const { root, hub, watcher } = await setup()
    const filePath = join(root, 'data.json')
    await writeFile(filePath, '{"v":1}')
    watcher.track(filePath)
    await delay(150)

    const updated = '{"v":2}'
    const nextEvent = waitForEvent(hub, e => e.type === 'file:changed' && e.path === filePath)
    await writeFile(filePath, updated)

    const event = await nextEvent
    expect(event).toMatchObject({
      type: 'file:changed',
      path: filePath,
      hash: hashContent(updated),
    })
    if (event.type === 'file:changed')
      expect(event.modifiedAt).toBeGreaterThan(0)
  })

  it('publishes file:removed on unlink and file:changed when recreated', async () => {
    const { root, hub, watcher } = await setup()
    const filePath = join(root, 'ephemeral.json')
    await writeFile(filePath, '{"alive":true}')
    watcher.track(filePath)
    await delay(150)

    const removedEvent = waitForEvent(hub, e => e.type === 'file:removed' && e.path === filePath)
    await unlink(filePath)
    expect(await removedEvent).toEqual({ type: 'file:removed', path: filePath })

    const recreated = '{"reborn":true}'
    const addedEvent = waitForEvent(hub, e => e.type === 'file:changed' && e.path === filePath)
    await writeFile(filePath, recreated)
    expect(await addedEvent).toMatchObject({
      type: 'file:changed',
      path: filePath,
      hash: hashContent(recreated),
    })
  })

  it('evicts the least recently tracked file when exceeding the cap', async () => {
    const { root, hub, watcher } = await setup({}, 2)
    const fileA = join(root, 'a.json')
    const fileB = join(root, 'b.json')
    const fileC = join(root, 'c.json')
    await Promise.all([
      writeFile(fileA, '{"name":"a1"}'),
      writeFile(fileB, '{"name":"b1"}'),
      writeFile(fileC, '{"name":"c1"}'),
    ])

    watcher.track(fileA)
    watcher.track(fileB)
    watcher.track(fileA)
    watcher.track(fileC)
    await delay(200)

    const received: ServerEvent[] = []
    hub.subscribe(event => received.push(event))

    const changeA = waitForEvent(hub, e => e.type === 'file:changed' && e.path === fileA)
    const changeC = waitForEvent(hub, e => e.type === 'file:changed' && e.path === fileC)
    await Promise.all([
      writeFile(fileA, '{"name":"a2"}'),
      writeFile(fileB, '{"name":"b2"}'),
      writeFile(fileC, '{"name":"c2"}'),
    ])

    await Promise.all([changeA, changeC])
    await delay(300)
    expect(received.some(e => e.path === fileB)).toBe(false)
  })

  it('supports polling mode when config.poll is true', async () => {
    const { root, hub, watcher } = await setup({ poll: true })
    const filePath = join(root, 'polled.json')
    await writeFile(filePath, '{"poll":1}')
    watcher.track(filePath)
    await delay(200)

    const updated = '{"poll":2}'
    const nextEvent = waitForEvent(hub, e => e.type === 'file:changed' && e.path === filePath, 5000)
    await writeFile(filePath, updated)

    expect(await nextEvent).toMatchObject({
      type: 'file:changed',
      path: filePath,
      hash: hashContent(updated),
    })
  })

  it('stops watching after close', async () => {
    const { root, hub, watcher } = await setup()
    const filePath = join(root, 'closed.json')
    await writeFile(filePath, '{"v":1}')
    watcher.track(filePath)
    await delay(100)

    await watcher.close()
    watcher.track(filePath)

    const received: ServerEvent[] = []
    hub.subscribe(event => received.push(event))
    await writeFile(filePath, '{"v":2}')
    await delay(300)
    expect(received).toEqual([])
  })
})
