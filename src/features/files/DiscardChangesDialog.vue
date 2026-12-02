<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  fileName: string
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const { t } = useI18n()
</script>

<template>
  <div
    role="alertdialog"
    aria-labelledby="discard-confirm-title"
    aria-describedby="discard-confirm-body"
    class="mx-2 mt-2 rounded-md border border-warning/40 bg-raised p-3 text-xs"
  >
    <p id="discard-confirm-title" class="font-medium text-fg">
      {{ t('files.confirmDiscardTitle') }}
    </p>
    <p id="discard-confirm-body" class="mt-1 text-muted">
      {{ t('files.confirmDiscard', { name: fileName }) }}
    </p>
    <div class="mt-2.5 flex items-center justify-end gap-2">
      <button
        type="button"
        class="cursor-pointer rounded border border-border px-2 py-1 text-fg transition-colors duration-200 hover:bg-surface"
        @click="emit('cancel')"
        @keydown.esc="emit('cancel')"
      >
        {{ t('files.cancel') }}
      </button>
      <button
        type="button"
        class="cursor-pointer rounded bg-accent px-2 py-1 font-medium text-canvas transition-colors duration-200 hover:bg-accent-strong"
        @click="emit('confirm')"
        @keydown.esc="emit('cancel')"
      >
        {{ t('files.discardAndOpen') }}
      </button>
    </div>
  </div>
</template>
