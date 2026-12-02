<script setup lang="ts">
import type { DirectoryEntry } from '#contracts/api.ts'
import type { ClientErrorCode } from '../../shared/api/api-error.ts'
import { ArrowUp, ChevronRight, FileBraces, Folder, RefreshCw } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError } from '../../shared/api/api-error.ts'
import { filesApi } from '../../shared/api/files-api.ts'
import { readSession } from '../../shared/session/session.ts'
import { useCurrentFile } from '../../shared/state/use-current-file.ts'
import { formatFileSize } from './format-file-size.ts'
import { buildBreadcrumbs, findContainingRoot, parentDirectory, resolveStartDirectory } from './path-breadcrumbs.ts'
import { useLiveEvents } from './use-live-events.ts'

const { t } = useI18n()
const currentFile = useCurrentFile()

const roots = ref<string[]>([])
const currentPath = ref<string | null>(null)
const entries = ref<DirectoryEntry[]>([])
const loading = ref(true)
const error = ref<ClientErrorCode | null>(null)
const pendingFile = ref<DirectoryEntry | null>(null)
const listRef = ref<HTMLUListElement | null>(null)

let activeLoadId = 0

function sortEntries(items: DirectoryEntry[]): DirectoryEntry[] {
  return [...items].sort((a, b) => a.kind === b.kind
    ? a.name.localeCompare(b.name)
    : a.kind === 'directory'
      ? -1
      : 1)
}

function toErrorCode(err: unknown): ClientErrorCode {
  return err instanceof ApiError
    ? err.code
    : 'internal'
}

async function loadDirectory(path: string): Promise<void> {
  const loadId = ++activeLoadId
  loading.value = true
  error.value = null
  pendingFile.value = null
  try {
    const response = await filesApi.directory(path)
    if (loadId !== activeLoadId)
      return
    currentPath.value = response.path
    entries.value = sortEntries(response.entries)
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

const { connected } = useLiveEvents((event) => {
  if (event.type === 'file:removed' && currentPath.value && parentDirectory(event.path) === currentPath.value)
    void loadDirectory(currentPath.value)
})

const breadcrumbs = computed(() => currentPath.value
  ? buildBreadcrumbs(currentPath.value, roots.value)
  : [])

const activeRoot = computed(() => currentPath.value
  ? findContainingRoot(currentPath.value, roots.value)
  : null)

const parentPath = computed(() => breadcrumbs.value.length > 1
  ? breadcrumbs.value[breadcrumbs.value.length - 2]!.path
  : null)

function onRootChange(event: Event): void {
  const nextRoot = (event.target as HTMLSelectElement).value
  if (nextRoot)
    void loadDirectory(nextRoot)
}

function onGoUp(): void {
  if (parentPath.value)
    void loadDirectory(parentPath.value)
}

function onRefresh(): void {
  if (currentPath.value)
    void loadDirectory(currentPath.value)
  else
    void initialize()
}

function onEntryClick(entry: DirectoryEntry): void {
  if (entry.kind === 'directory') {
    void loadDirectory(entry.path)
    return
  }
  if (entry.path === currentFile.state.path)
    return
  if (currentFile.isDirty.value) {
    pendingFile.value = entry
    return
  }
  pendingFile.value = null
  void currentFile.open(entry.path)
}

function confirmDiscard(): void {
  const target = pendingFile.value
  pendingFile.value = null
  if (target)
    void currentFile.open(target.path)
}

function cancelDiscard(): void {
  pendingFile.value = null
}

function onListKeydown(event: KeyboardEvent): void {
  if (!listRef.value)
    return
  const buttons = Array.from(listRef.value.querySelectorAll<HTMLButtonElement>('button[data-file-entry]'))
  if (buttons.length === 0)
    return
  const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement)
  if (activeIndex < 0)
    return

  let nextIndex = activeIndex
  if (event.key === 'ArrowDown')
    nextIndex = Math.min(activeIndex + 1, buttons.length - 1)
  else if (event.key === 'ArrowUp')
    nextIndex = Math.max(activeIndex - 1, 0)
  else if (event.key === 'Home')
    nextIndex = 0
  else if (event.key === 'End')
    nextIndex = buttons.length - 1
  else
    return

  event.preventDefault()
  buttons[nextIndex]?.focus()
}

function isActiveFile(entry: DirectoryEntry): boolean {
  return entry.kind === 'file' && entry.path === currentFile.state.path
}

onMounted(() => {
  void initialize()
})
</script>

<template>
  <section class="flex h-full flex-col text-sm">
    <div class="border-b border-border px-3 py-2.5">
      <div v-if="roots.length > 1" class="mb-2">
        <label for="file-sidebar-root" class="sr-only">{{ t('files.roots') }}</label>
        <select
          id="file-sidebar-root"
          class="w-full cursor-pointer rounded-md border border-border bg-raised px-2 py-1 font-mono text-xs text-fg transition-colors duration-200 hover:border-accent"
          :value="activeRoot ?? roots[0]"
          @change="onRootChange"
        >
          <option v-for="root in roots" :key="root" :value="root">
            {{ root }}
          </option>
        </select>
      </div>

      <div class="flex items-start justify-between gap-1">
        <nav class="min-w-0 flex-1" :aria-label="t('files.breadcrumbs')">
          <ol class="flex flex-wrap items-center gap-0.5 font-mono text-xs">
            <li
              v-for="(segment, index) in breadcrumbs"
              :key="segment.path"
              class="flex max-w-full items-center gap-0.5"
            >
              <ChevronRight
                v-if="index > 0"
                class="size-3.5 shrink-0 text-muted"
                aria-hidden="true"
              />
              <button
                v-if="index < breadcrumbs.length - 1"
                type="button"
                class="max-w-36 cursor-pointer truncate rounded px-1 py-0.5 text-muted transition-colors duration-200 hover:bg-raised hover:text-fg"
                :title="segment.path"
                @click="loadDirectory(segment.path)"
              >
                {{ segment.label }}
              </button>
              <span
                v-else
                class="max-w-40 truncate px-1 py-0.5 font-medium text-fg"
                aria-current="location"
                :title="segment.path"
              >
                {{ segment.label }}
              </span>
            </li>
          </ol>
        </nav>

        <div class="flex shrink-0 items-center gap-0.5">
          <button
            v-if="parentPath"
            type="button"
            class="cursor-pointer rounded p-1 text-muted transition-colors duration-200 hover:bg-raised hover:text-fg"
            :aria-label="t('files.goUp')"
            :title="t('files.goUp')"
            @click="onGoUp"
          >
            <ArrowUp class="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="cursor-pointer rounded p-1 text-muted transition-colors duration-200 hover:bg-raised hover:text-fg"
            :aria-label="t('files.refresh')"
            :title="t('files.refresh')"
            @click="onRefresh"
          >
            <RefreshCw class="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>

    <div
      v-if="pendingFile"
      role="alertdialog"
      aria-labelledby="discard-confirm-title"
      aria-describedby="discard-confirm-body"
      class="mx-2 mt-2 rounded-md border border-warning/40 bg-raised p-3 text-xs"
    >
      <p id="discard-confirm-title" class="font-medium text-fg">
        {{ t('files.confirmDiscardTitle') }}
      </p>
      <p id="discard-confirm-body" class="mt-1 text-muted">
        {{ t('files.confirmDiscard', { name: pendingFile.name }) }}
      </p>
      <div class="mt-2.5 flex items-center justify-end gap-2">
        <button
          type="button"
          class="cursor-pointer rounded border border-border px-2 py-1 text-fg transition-colors duration-200 hover:bg-surface"
          @click="cancelDiscard"
          @keydown.esc="cancelDiscard"
        >
          {{ t('files.cancel') }}
        </button>
        <button
          type="button"
          class="cursor-pointer rounded bg-accent px-2 py-1 font-medium text-canvas transition-colors duration-200 hover:bg-accent-strong"
          @click="confirmDiscard"
          @keydown.esc="cancelDiscard"
        >
          {{ t('files.discardAndOpen') }}
        </button>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto px-2 py-2">
      <p v-if="loading && entries.length === 0" class="px-2 py-3 text-xs text-muted">
        {{ t('files.loading') }}
      </p>

      <div v-else-if="error" class="rounded-md border border-danger/30 bg-raised p-3 text-xs">
        <p class="text-danger">
          {{ t(`app.errors.${error}`) }}
        </p>
        <button
          type="button"
          class="mt-2 cursor-pointer rounded border border-border px-2 py-1 text-fg transition-colors duration-200 hover:border-accent"
          @click="onRefresh"
        >
          {{ t('files.retry') }}
        </button>
      </div>

      <p v-else-if="entries.length === 0" class="px-2 py-3 text-xs text-muted">
        {{ t('files.empty') }}
      </p>

      <ul
        v-else
        ref="listRef"
        class="space-y-0.5"
        :aria-label="t('files.entries')"
      >
        <li v-for="entry in entries" :key="entry.path">
          <button
            type="button"
            data-file-entry
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border-l-2 px-2 py-1.5 text-left transition-colors duration-200"
            :class="isActiveFile(entry)
              ? 'border-accent bg-accent-soft font-medium text-fg'
              : 'border-transparent text-fg hover:bg-raised'"
            :aria-current="isActiveFile(entry) ? 'true' : undefined"
            @click="onEntryClick(entry)"
            @keydown="onListKeydown"
          >
            <span class="flex min-w-0 items-center gap-2">
              <Folder
                v-if="entry.kind === 'directory'"
                class="size-4 shrink-0 text-info"
                aria-hidden="true"
              />
              <FileBraces
                v-else
                class="size-4 shrink-0"
                :class="isActiveFile(entry) ? 'text-accent' : 'text-muted'"
                aria-hidden="true"
              />
              <span class="truncate font-mono text-xs">{{ entry.name }}</span>
            </span>
            <span
              v-if="entry.kind === 'file' && entry.size !== undefined"
              class="shrink-0 font-mono text-xs text-muted"
            >
              {{ formatFileSize(entry.size) }}
            </span>
          </button>
        </li>
      </ul>
    </div>

    <div
      role="status"
      aria-live="polite"
      class="flex items-center gap-2 border-t border-border px-3 py-2 text-xs text-muted"
    >
      <span
        class="size-2 shrink-0 rounded-full"
        :class="connected ? 'bg-accent' : 'bg-warning'"
        aria-hidden="true"
      />
      <span>{{ connected ? t('files.liveConnected') : t('files.liveReconnecting') }}</span>
    </div>
  </section>
</template>
