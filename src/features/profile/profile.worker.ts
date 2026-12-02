import type { ProfileWorkerRequest, ProfileWorkerResponse } from './profile-types.ts'
import { parseJsonInput } from './parse-json-input.ts'
import { profileValue } from './profile-value.ts'

interface WorkerScope {
  addEventListener: (type: 'message', listener: (event: MessageEvent<ProfileWorkerRequest>) => void) => void
  postMessage: (message: ProfileWorkerResponse) => void
}

const workerScope = globalThis as unknown as WorkerScope

workerScope.addEventListener('message', (event) => {
  const { requestId, content, isJsonl } = event.data
  try {
    const parsed = parseJsonInput(content, isJsonl)
    const profile = profileValue(parsed)
    workerScope.postMessage({ requestId, status: 'ready', profile })
  }
  catch {
    workerScope.postMessage({ requestId, status: 'invalid' })
  }
})
