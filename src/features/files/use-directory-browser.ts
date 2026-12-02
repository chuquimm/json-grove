import type { DirectoryEntry } from '#contracts/api.ts'
import type { ClientErrorCode } from '../../shared/api/api-error.ts'
import { computed, readonly, ref } from 'vue'
import { ApiError } from '../../shared/api/api-error.ts'
import { filesApi } from '../../shared/api/files-api.ts'
import { readSession } from '../../shared/session/session.ts'
import { buildBreadcrumbs, findContainingRoot, resolveStartDirectory } from './path-breadcrumbs.ts'

function toErrorCode(err: unknown): ClientErrorCode {
  return err instanceof ApiError
    ? err.code
    : 'internal'
}

export function useDirectoryBrowser() {
  const roots = ref<string[]>([])
  const currentPath = ref<string | null>(null)
  const entries = ref<DirectoryEntry[]>([])
  const loading = ref(true)
  const error = ref<ClientErrorCode | null>(null)

  let activeLoadId = 0

  const breadcrumbs = computed(() => currentPath.value
    ? buildBreadcrumbs(currentPath.value, roots.value)
    : [])

  const activeRoot = computed(() => currentPath.value
    ? findContainingRoot(currentPath.value, roots.value)
    : null)

  const parentPath = computed(() => breadcrumbs.value.length > 1
    ? breadcrumbs.value[breadcrumbs.value.length - 2]!.path
    : null)

  async function loadDirectory(path: string): Promise<void> {
    const loadId = ++activeLoadId
    loading.value = true
    error.value = null
    try {
      const response = await filesApi.directory(path)
      if (loadId !== activeLoadId)
        return
      currentPath.value = response.path
      entries.value = response.entries
    }
    catch (err) {
      if (loadId !== activeLoadId)
        return
      error.value = toErrorCode(err)
    }
    finally {
      if (loadId === activeLoadId)
        loading.value = false
    }
  }

  async function initialize(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const response = await filesApi.roots()
      roots.value = response.roots
      const startDir = resolveStartDirectory(readSession(), response.roots)
      if (startDir)
        await loadDirectory(startDir)
      else
        loading.value = false
    }
    catch (err) {
      error.value = toErrorCode(err)
      loading.value = false
    }
  }

  function goUp(): Promise<void> {
    return parentPath.value
      ? loadDirectory(parentPath.value)
      : Promise.resolve()
  }

  function refresh(): Promise<void> {
    return currentPath.value
      ? loadDirectory(currentPath.value)
      : initialize()
  }

  return {
    roots: readonly(roots),
    currentPath: readonly(currentPath),
    entries: readonly(entries),
    loading: readonly(loading),
    error: readonly(error),
    breadcrumbs,
    activeRoot,
    parentPath,
    loadDirectory,
    initialize,
    goUp,
    refresh,
  }
}
