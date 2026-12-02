import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { WS_PATH, WS_PROTOCOL, WS_TOKEN_PROTOCOL_PREFIX } from '#contracts/api.ts'
import { useLiveEvents } from './use-live-events.ts'

const handleDiskChange = vi.fn()
const readSessionToken = vi.fn<() => string | null>()

vi.mock('../../shared/session/session.ts', () => ({
  readSessionToken: () => readSessionToken(),
}))

vi.mock('../../shared/state/use-current-file.ts', () => ({
  useCurrentFile: () => ({
    handleDiskChange,
  }),
}))

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  readonly url: string
  readonly protocols: string | string[] | undefined
  readonly listeners = new Map<string, Set<(event: unknown) => void>>()
  closed = false

  constructor(url: string, protocols?: string | string[]) {
    this.url = url
    this.protocols = protocols
    FakeWebSocket.instances.push(this)
  }

  addEventListener(type: string, listener: (event: unknown) => void): void {
    const set = this.listeners.get(type) ?? new Set()
    set.add(listener)
    this.listeners.set(type, set)
  }

  emit(type: string, event: unknown = {}): void {
    for (const listener of this.listeners.get(type) ?? [])
      listener(event)
  }

  close(): void {
    if (this.closed)
      return
    this.closed = true
    this.emit('close')
  }
}

describe('useLiveEvents', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetAllMocks()
    FakeWebSocket.instances = []
    readSessionToken.mockReturnValue('abc-token')
    vi.stubGlobal('WebSocket', FakeWebSocket)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  function mountHost() {
    let connected!: ReturnType<typeof useLiveEvents>['connected']
    const Host = defineComponent({
      setup() {
        const live = useLiveEvents()
        connected = live.connected
        return () => null
      },
    })
    const wrapper = mount(Host)
    return { wrapper, connected }
  }

  it('connects with the protocol and token subprotocol and forwards file:changed', () => {
    const { wrapper, connected } = mountHost()
    expect(FakeWebSocket.instances).toHaveLength(1)
    const ws = FakeWebSocket.instances[0]!
    expect(ws.url).toBe(`ws://${window.location.host}${WS_PATH}`)
    expect(ws.protocols).toEqual([WS_PROTOCOL, `${WS_TOKEN_PROTOCOL_PREFIX}abc-token`])
    expect(connected.value).toBe(false)

    ws.emit('open')
    expect(connected.value).toBe(true)

    ws.emit('message', {
      data: JSON.stringify({
        type: 'file:changed',
        path: '/tmp/a.json',
        hash: 'h2',
        modifiedAt: 10,
      }),
    })
    expect(handleDiskChange).toHaveBeenCalledWith('/tmp/a.json', 'h2')

    wrapper.unmount()
    expect(ws.closed).toBe(true)
  })

  it('reconnects with exponential backoff after close and stops after unmount', () => {
    const { wrapper, connected } = mountHost()
    const first = FakeWebSocket.instances[0]!
    first.emit('open')
    expect(connected.value).toBe(true)

    first.emit('close')
    expect(connected.value).toBe(false)

    vi.advanceTimersByTime(999)
    expect(FakeWebSocket.instances).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(FakeWebSocket.instances).toHaveLength(2)

    const second = FakeWebSocket.instances[1]!
    second.emit('close')
    vi.advanceTimersByTime(1999)
    expect(FakeWebSocket.instances).toHaveLength(2)
    vi.advanceTimersByTime(1)
    expect(FakeWebSocket.instances).toHaveLength(3)

    wrapper.unmount()
    vi.advanceTimersByTime(60_000)
    expect(FakeWebSocket.instances).toHaveLength(3)
  })
})
