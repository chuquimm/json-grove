<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from './LocaleSwitcher.vue'

const { t } = useI18n()
</script>

<template>
  <header class="flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-2">
    <div class="flex items-baseline gap-3">
      <span class="font-mono text-base font-medium text-accent">{{ t('app.name') }}</span>
      <span class="text-sm text-muted">{{ t('app.tagline') }}</span>
    </div>
    <LocaleSwitcher />
  </header>
</template>
