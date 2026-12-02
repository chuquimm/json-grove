import type { SupportedLocale } from './supported-locales.ts'
import { useI18n } from 'vue-i18n'
import { LOCALE_STORAGE_KEY } from './supported-locales.ts'

export function useLocale() {
  const { locale } = useI18n({ useScope: 'global' })
  function setLocale(next: SupportedLocale): void {
    locale.value = next
    localStorage.setItem(LOCALE_STORAGE_KEY, next)
    document.documentElement.lang = next
  }
  return { locale, setLocale }
}
