import type { ProfileWorkerRequest, ProfileWorkerResponse } from './profile-types.ts'
import type { ProfileSource, ProfileWorkerLike } from './use-profile.ts'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive } from 'vue'
import { profileValue } from './profile-value.ts'
import { PROFILE_DEBOUNCE_MS, useProfile } from './use-profile.ts'

class FakeWorker implements ProfileWorkerLike {
  posted: ProfileWorkerRequest[] = []
  terminated = false
  private messageListeners: Array<(event: MessageEvent<ProfileWorkerResponse>) => void> = []
  private errorListeners: Array<() => void> = []

  postMessage(message: ProfileWorkerRequest): void {
    this.posted.push(message)
  }

  addEventListener(type: 'message', listener: (event: MessageEvent<ProfileWorkerResponse>) => void): void
  addEventListener(type: 'error', listener: () => void): void
  addEventListener(type: 'message' | 'error', listener: ((event: MessageEvent<ProfileWorkerResponse>) => void) | (() => void)): void {
    if (type === 'message')
      this.messageListeners.push(listener as (event: MessageEvent<ProfileWorkerResponse>) => void)
    else
      this.errorListeners.push(listener as () => void)
  }

  terminate(): void {
    this.terminated = true
  }

  emitMessage(data: ProfileWorkerResponse): void {
    for (const listener of this.messageListeners)
      listener({ data } as MessageEvent<ProfileWorkerResponse>)
  }

  emitError(): void {
    for (const listener of this.errorListeners)
      listener()
  }
}

interface MutableSource {
  path: string | null
  content: string
  status: 'idle' | 'loading' | 'ready' | 'saving'
}

function mountUseProfile(source: ProfileSource, worker: FakeWorker) {
  let result!: ReturnType<typeof useProfile>
  const Harness = defineComponent({
    setup() {
      result = useProfile({
        source,
        createWorker: () => worker,
      })
      return () => null
    },
  })
  const wrapper = mount(Harness)
  return { wrapper, result }
}

describe('useProfile', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts in empty status when no file is open', () => {
    const source = reactive<MutableSource>({ path: null, content: '', status: 'idle' })
    const worker = new FakeWorker()
    const { result, wrapper } = mountUseProfile(source, worker)

    expect(result.status.value).toBe('empty')
    expect(result.profile.value).toBeNull()
    expect(worker.posted).toHaveLength(0)

    wrapper.unmount()
    expect(worker.terminated).toBe(true)
  })

  it('debounces worker requests by 300ms and sends isJsonl for .jsonl files', async () => {
    const source = reactive<MutableSource>({
      path: '/logs/events.jsonl',
      content: '{"id":1}',
      status: 'ready',
    })
    const worker = new FakeWorker()
    const { result, wrapper } = mountUseProfile(source, worker)

    expect(result.status.value).toBe('loading')
    expect(worker.posted).toHaveLength(0)

    vi.advanceTimersByTime(150)
    source.content = '{"id":1}\n{"id":2}'
    await nextTick()

    vi.advanceTimersByTime(200)
    expect(worker.posted).toHaveLength(0)

    vi.advanceTimersByTime(100)
    expect(worker.posted).toHaveLength(1)
    expect(worker.posted[0]).toMatchObject({
      content: '{"id":1}\n{"id":2}',
      isJsonl: true,
    })

    const computedProfile = profileValue([
      { id: 1 },
      { id: 2 },
    ])
    worker.emitMessage({ requestId: worker.posted[0]!.requestId, status: 'ready', profile: computedProfile })

    expect(result.status.value).toBe('ready')
    expect(result.profile.value).toEqual(computedProfile)
    wrapper.unmount()
  })

  it('ignores stale worker results using requestId', async () => {
    const source = reactive<MutableSource>({
      path: '/data.json',
      content: '{"a":1}',
      status: 'ready',
    })
    const worker = new FakeWorker()
    const { result, wrapper } = mountUseProfile(source, worker)

    vi.advanceTimersByTime(PROFILE_DEBOUNCE_MS)
    expect(worker.posted).toHaveLength(1)
    const firstId = worker.posted[0]!.requestId

    source.content = '{"b":2}'
    await nextTick()
    vi.advanceTimersByTime(PROFILE_DEBOUNCE_MS)
    expect(worker.posted).toHaveLength(2)
    const secondId = worker.posted[1]!.requestId

    worker.emitMessage({
      requestId: firstId,
      status: 'ready',
      profile: profileValue({ a: 1 }),
    })
    expect(result.profile.value).toBeNull()

    const latestProfile = profileValue({ b: 2 })
    worker.emitMessage({ requestId: secondId, status: 'ready', profile: latestProfile })
    expect(result.status.value).toBe('ready')
    expect(result.profile.value).toEqual(latestProfile)
    wrapper.unmount()
  })

  it('enters invalid status when the worker reports invalid JSON or errors', () => {
    const source = reactive<MutableSource>({
      path: '/broken.json',
      content: '{bad',
      status: 'ready',
    })
    const worker = new FakeWorker()
    const { result, wrapper } = mountUseProfile(source, worker)

    vi.advanceTimersByTime(PROFILE_DEBOUNCE_MS)
    const reqId = worker.posted[0]!.requestId
    worker.emitMessage({ requestId: reqId, status: 'invalid' })

    expect(result.status.value).toBe('invalid')
    expect(result.profile.value).toBeNull()
    wrapper.unmount()
  })
})
