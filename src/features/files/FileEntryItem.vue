<script setup lang="ts">
import type { DirectoryEntry } from '#contracts/api.ts'
import { FileBraces, Folder } from '@lucide/vue'
import { formatFileSize } from './format-file-size.ts'

defineProps<{
  entry: DirectoryEntry
  active: boolean
}>()

const emit = defineEmits<{
  select: [entry: DirectoryEntry]
  keydown: [event: KeyboardEvent]
}>()
</script>

<template>
  <li>
    <button
      type="button"
      data-file-entry
      class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border-l-2 px-2 py-1.5 text-left transition-colors duration-200"
      :class="active
        ? 'border-accent bg-accent-soft font-medium text-fg'
        : 'border-transparent text-fg hover:bg-raised'"
      :aria-current="active ? 'true' : undefined"
      @click="emit('select', entry)"
      @keydown="emit('keydown', $event)"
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
          :class="active ? 'text-accent' : 'text-muted'"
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
</template>
