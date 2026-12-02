import type { I18n } from 'vue-i18n'
import { createI18n } from 'vue-i18n'
import { collectMessages } from './collect-messages.ts'
import { detectLocale } from './detect-locale.ts'
import { localeModules } from './locale-modules.ts'
import { FALLBACK_LOCALE, LOCALE_STORAGE_KEY } from './supported-locales.ts'

export function createAppI18n(): I18n {
  const locale = detectLocale(localStorage.getItem(LOCALE_STORAGE_KEY), navigator.languages)
  document.documentElement.lang = locale
  return createI18n({
    legacy: false,
    locale,
    fallbackLocale: FALLBACK_LOCALE,
    messages: collectMessages(localeModules),
  })
}
