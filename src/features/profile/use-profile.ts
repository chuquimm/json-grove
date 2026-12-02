import type { Profile, ProfileWorkerRequest, ProfileWorkerResponse } from './profile-types.ts'
import { onUnmounted, ref, shallowRef, watch } from 'vue'
import { useCurrentFile } from '../../shared/state/use-current-file.ts'
import { isJsonlPath } from './parse-json-input.ts'
import ProfileWorker from './profile.worker.ts?worker'

export const PROFILE_DEBOUNCE_MS = 300

export type ProfileStatus = 'empty' | 'loading' | 'ready' | 'invalid'

export interface ProfileSource {
  readonly path: string | null
  readonly content: string
  readonly status: 'idle' | 'loading' | 'ready' | 'saving'
}

export interface ProfileWorkerLike {
  postMessage: (message: ProfileWorkerRequest) => void
  addEventListener: {
    (type: 'message', listener: (event: MessageEvent<ProfileWorkerResponse>) => void): void
    (type: 'error', listener: () => void): void
  }
  terminate: () => void
}

interface UseProfileOptions {
  source?: ProfileSource
  createWorker?: () => ProfileWorkerLike
  debounceMs?: number
}

export function useProfile(options: UseProfileOptions = {}) {
  const source = options.source ?? useCurrentFile().state
  const debounceMs = options.debounceMs ?? PROFILE_DEBOUNCE_MS
  const createWorker: () => ProfileWorkerLike = options.createWorker ?? (() => new ProfileWorker())

  const status = ref<ProfileStatus>('empty')
  const profile = shallowRef<Profile | null>(null)

  const worker = createWorker()
  let latestRequestId = 0
  let timerId: ReturnType<typeof setTimeout> | null = null
  let lastPath: string | null = null

  function clearPendingTimer(): void {
    if (timerId !== null) {
      clearTimeout(timerId)
      timerId = null
    }
  }

  worker.addEventListener('message', (event) => {
    const response = event.data
    if (response.requestId !== latestRequestId)
      return

    if (response.status === 'ready') {
      profile.value = response.profile
      status.value = 'ready'
    }
    else {
      profile.value = null
      status.value = 'invalid'
    }
  })

  worker.addEventListener('error', () => {
    profile.value = null
    status.value = 'invalid'
  })

  watch(
    () => [source.path, source.content, source.status] as const,
    ([path, content, fileStatus]) => {
      clearPendingTimer()

      if (!path) {
        latestRequestId += 1
        lastPath = null
        profile.value = null
        status.value = 'empty'
        return
      }

      if (path !== lastPath) {
        lastPath = path
        profile.value = null
      }

      if (fileStatus === 'loading') {
        latestRequestId += 1
        status.value = 'loading'
        return
      }

      status.value = 'loading'
      latestRequestId += 1
      const requestId = latestRequestId
      const isJsonl = isJsonlPath(path)

      timerId = setTimeout(() => {
        timerId = null
        worker.postMessage({
          requestId,
          content,
          isJsonl,
        })
      }, debounceMs)
    },
    { immediate: true },
  )

  onUnmounted(() => {
    clearPendingTimer()
    worker.terminate()
  })

  return {
    status,
    profile,
  }
}
