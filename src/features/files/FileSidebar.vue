<script setup lang="ts">
import type { DirectoryEntry } from '#contracts/api.ts'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCurrentFile } from '../../shared/state/use-current-file.ts'
import DiscardChangesDialog from './DiscardChangesDialog.vue'
import FileEntryItem from './FileEntryItem.vue'
import { parentDirectory } from './path-breadcrumbs.ts'
import SidebarBreadcrumbs from './SidebarBreadcrumbs.vue'
import { useDirectoryBrowser } from './use-directory-browser.ts'
import { useLiveEvents } from './use-live-events.ts'

const { t } = useI18n()
const currentFile = useCurrentFile()
const browser = useDirectoryBrowser()

const pendingFile = ref<DirectoryEntry | null>(null)
const listRef = ref<HTMLUListElement | null>(null)

const { connected } = useLiveEvents((event) => {
  if (event.type === 'file:removed' && browser.currentPath.value && parentDirectory(event.path) === browser.currentPath.value)
    void browser.refresh()
})

function openDirectory(path: string): void {
  pendingFile.value = null
  void browser.loadDirectory(path)
}

function goUp(): void {
  pendingFile.value = null
  void browser.goUp()
}

function refresh(): void {
  pendingFile.value = null
  void browser.refresh()
}

function onSelectEntry(entry: DirectoryEntry): void {
  if (entry.kind === 'directory') {
    openDirectory(entry.path)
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

onMounted(() => {
  void browser.initialize()
})
</script>

<template>
  <section class="flex h-full flex-col text-sm">
    <SidebarBreadcrumbs
      :roots="browser.roots.value"
      :breadcrumbs="browser.breadcrumbs.value"
      :active-root="browser.activeRoot.value"
      :can-go-up="browser.parentPath.value !== null"
      @navigate="openDirectory"
      @go-up="goUp"
      @refresh="refresh"
    />

    <DiscardChangesDialog
      v-if="pendingFile"
      :file-name="pendingFile.name"
      @confirm="confirmDiscard"
      @cancel="cancelDiscard"
    />

    <div class="min-h-0 flex-1 overflow-y-auto px-2 py-2">
      <p v-if="browser.loading.value && browser.entries.value.length === 0" class="px-2 py-3 text-xs text-muted">
        {{ t('files.loading') }}
      </p>

      <div v-else-if="browser.error.value" class="rounded-md border border-danger/30 bg-raised p-3 text-xs">
        <p class="text-danger">
          {{ t(`app.errors.${browser.error.value}`) }}
        </p>
        <button
          type="button"
          class="mt-2 cursor-pointer rounded border border-border px-2 py-1 text-fg transition-colors duration-200 hover:border-accent"
          @click="refresh"
        >
          {{ t('files.retry') }}
        </button>
      </div>

      <p v-else-if="browser.entries.value.length === 0" class="px-2 py-3 text-xs text-muted">
        {{ t('files.empty') }}
      </p>

      <ul
        v-else
        ref="listRef"
        class="space-y-0.5"
        :aria-label="t('files.entries')"
      >
        <FileEntryItem
          v-for="entry in browser.entries.value"
          :key="entry.path"
          :entry="entry"
          :active="entry.kind === 'file' && entry.path === currentFile.state.path"
          @select="onSelectEntry"
          @keydown="onListKeydown"
        />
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
