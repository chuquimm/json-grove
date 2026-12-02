<script setup lang="ts">
import type { Mode } from 'vanilla-jsoneditor'
import { CircleDot, LoaderCircle, Save } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { truncatePathMiddle } from './truncate-path.ts'

const props = defineProps<{
  path: string
  isDirty: boolean
  isSaving: boolean
  hasErrors: boolean
  mode: Mode
  isJsonl: boolean
}>()

const emit = defineEmits<{
  save: []
}>()

const { t } = useI18n()

const displayPath = computed(() => truncatePathMiddle(props.path))
const saveDisabled = computed(() => !props.isDirty || props.isSaving || props.hasErrors)
const modeHint = computed(() => t(`editor.modeHints.${props.mode}`))
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-3 py-2">
    <div class="flex min-w-0 items-center gap-2.5">
      <span
        class="truncate font-mono text-sm text-fg"
        :title="props.path"
      >
        {{ displayPath }}
      </span>
      <span
        v-if="props.isJsonl"
        class="shrink-0 rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-xs text-muted"
      >
        {{ t('editor.jsonlBadge') }}
      </span>
      <span class="truncate text-xs text-muted">
        {{ modeHint }}
      </span>
    </div>

    <div class="flex shrink-0 items-center gap-3">
      <span
        v-if="props.isDirty"
        class="inline-flex items-center gap-1.5 text-xs font-medium text-warning"
        role="status"
      >
        <CircleDot class="size-3.5 shrink-0" aria-hidden="true" />
        <span>{{ t('editor.unsavedChanges') }}</span>
      </span>

      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-canvas transition-colors duration-200 hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="saveDisabled"
        :title="t('editor.saveShortcut')"
        @click="emit('save')"
      >
        <LoaderCircle v-if="props.isSaving" class="size-3.5 animate-spin" aria-hidden="true" />
        <Save v-else class="size-3.5" aria-hidden="true" />
        <span>{{ props.isSaving ? t('editor.saving') : t('editor.save') }}</span>
      </button>
    </div>
  </div>
</template>
