<script setup lang="ts">
import type { ClientErrorCode } from '../../shared/api/api-error.ts'
import { AlertCircle, AlertTriangle } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  error: ClientErrorCode | null
  jsonlErrorLine: number | null
  changedOnDisk: boolean
  keptLocalVersion: boolean
}>()

const emit = defineEmits<{
  reload: []
  keepLocal: []
}>()

const { t } = useI18n()
</script>

<template>
  <div v-if="props.error || props.jsonlErrorLine !== null || props.changedOnDisk" class="flex flex-col">
    <div
      v-if="props.error"
      role="alert"
      class="flex items-center gap-2 border-b border-danger/40 bg-raised px-3 py-2 text-sm text-fg"
    >
      <AlertCircle class="size-4 shrink-0 text-danger" aria-hidden="true" />
      <span>{{ t(`app.errors.${props.error}`) }}</span>
    </div>

    <div
      v-if="props.jsonlErrorLine !== null"
      role="alert"
      class="flex items-center gap-2 border-b border-danger/40 bg-raised px-3 py-2 text-sm text-fg"
    >
      <AlertCircle class="size-4 shrink-0 text-danger" aria-hidden="true" />
      <span>{{ t('editor.jsonlInvalidLine', { line: props.jsonlErrorLine }) }}</span>
    </div>

    <div
      v-if="props.changedOnDisk"
      role="alert"
      class="flex flex-wrap items-center justify-between gap-2 border-b border-warning/40 bg-raised px-3 py-2 text-sm text-fg"
    >
      <div class="flex items-center gap-2">
        <AlertTriangle class="size-4 shrink-0 text-warning" aria-hidden="true" />
        <span>
          {{ props.keptLocalVersion
            ? t('editor.changedOnDisk.keepConflictHint')
            : t('editor.changedOnDisk.message') }}
        </span>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="cursor-pointer rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-fg transition-colors duration-200 hover:border-accent"
          @click="emit('reload')"
        >
          {{ t('editor.changedOnDisk.reload') }}
        </button>
        <button
          v-if="!props.keptLocalVersion"
          type="button"
          class="cursor-pointer rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-muted transition-colors duration-200 hover:border-warning hover:text-fg"
          @click="emit('keepLocal')"
        >
          {{ t('editor.changedOnDisk.keepMine') }}
        </button>
      </div>
    </div>
  </div>
</template>
