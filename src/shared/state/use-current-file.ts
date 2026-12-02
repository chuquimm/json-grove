import type { ClientErrorCode } from '../api/api-error.ts'
import { computed, reactive, readonly } from 'vue'
import { ApiError } from '../api/api-error.ts'
import { filesApi } from '../api/files-api.ts'

type Status = 'idle' | 'loading' | 'ready' | 'saving'

interface CurrentFileState {
  path: string | null
  content: string
  savedContent: string
  hash: string
  status: Status
  error: ClientErrorCode | null
  changedOnDisk: boolean
}

const state = reactive<CurrentFileState>({
  path: null,
  content: '',
  savedContent: '',
  hash: '',
  status: 'idle',
  error: null,
  changedOnDisk: false,
})

const isDirty = computed(() => state.content !== state.savedContent)

function toErrorCode(error: unknown): ClientErrorCode {
  return error instanceof ApiError
    ? error.code
    : 'internal'
}

async function open(path: string): Promise<void> {
  state.status = 'loading'
  state.error = null
  try {
    const file = await filesApi.read(path)
    Object.assign(state, {
      path: file.path,
      content: file.content,
      savedContent: file.content,
      hash: file.hash,
      status: 'ready',
      changedOnDisk: false,
    })
  }
  catch (error) {
    Object.assign(state, {
      status: state.path ? 'ready' : 'idle',
      error: toErrorCode(error),
    })
  }
}

function updateContent(content: string): void {
  state.content = content
}

async function save(): Promise<void> {
  if (!state.path || !isDirty.value)
    return
  state.status = 'saving'
  state.error = null
  const content = state.content
  try {
    const result = await filesApi.save({ path: state.path, content, baseHash: state.hash })
    Object.assign(state, { savedContent: content, hash: result.hash, changedOnDisk: false })
  }
  catch (error) {
    state.error = toErrorCode(error)
  }
  finally {
    state.status = 'ready'
  }
}

async function handleDiskChange(path: string, hash: string): Promise<void> {
  if (path !== state.path || hash === state.hash)
    return
  if (isDirty.value)
    state.changedOnDisk = true
  else
    await open(path)
}

function discardAndReload(): Promise<void> {
  return state.path
    ? open(state.path)
    : Promise.resolve()
}

export function useCurrentFile() {
  return {
    state: readonly(state),
    isDirty,
    open,
    updateContent,
    save,
    handleDiskChange,
    discardAndReload,
  }
}
