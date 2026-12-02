<script setup lang="ts">
import type { SupportedLocale } from '../../i18n/supported-locales.ts'
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LOCALES } from '../../i18n/supported-locales.ts'
import { useLocale } from '../../i18n/use-locale.ts'

const { t } = useI18n()
const { locale, setLocale } = useLocale()

function onChange(event: Event): void {
  setLocale((event.target as HTMLSelectElement).value as SupportedLocale)
}
</script>

<template>
  <div class="flex items-center gap-2 text-sm text-muted">
    <label for="locale-switcher">{{ t('app.language') }}</label>
    <select
      id="locale-switcher"
      class="cursor-pointer rounded-md border border-border bg-raised px-2 py-1 text-fg transition-colors duration-200 hover:border-accent"
      :value="locale"
      @change="onChange"
    >
      <option v-for="code in SUPPORTED_LOCALES" :key="code" :value="code">
        {{ t(`app.languages.${code}`) }}
      </option>
    </select>
  </div>
</template>
