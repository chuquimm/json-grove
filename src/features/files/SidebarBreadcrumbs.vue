<script setup lang="ts">
import type { BreadcrumbSegment } from './path-breadcrumbs.ts'
import { ArrowUp, ChevronRight, RefreshCw } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

defineProps<{
  roots: readonly string[]
  breadcrumbs: readonly BreadcrumbSegment[]
  activeRoot: string | null
  canGoUp: boolean
}>()

const emit = defineEmits<{
  navigate: [path: string]
  goUp: []
  refresh: []
}>()

const { t } = useI18n()

function onRootChange(event: Event): void {
  const nextRoot = (event.target as HTMLSelectElement).value
  if (nextRoot)
    emit('navigate', nextRoot)
}
</script>

<template>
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
              @click="emit('navigate', segment.path)"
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
          v-if="canGoUp"
          type="button"
          class="cursor-pointer rounded p-1 text-muted transition-colors duration-200 hover:bg-raised hover:text-fg"
          :aria-label="t('files.goUp')"
          :title="t('files.goUp')"
          @click="emit('goUp')"
        >
          <ArrowUp class="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="cursor-pointer rounded p-1 text-muted transition-colors duration-200 hover:bg-raised hover:text-fg"
          :aria-label="t('files.refresh')"
          :title="t('files.refresh')"
          @click="emit('refresh')"
        >
          <RefreshCw class="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>
