import type { SupportedLocale } from './supported-locales.ts'
import { FALLBACK_LOCALE, isSupportedLocale } from './supported-locales.ts'

export function detectLocale(stored: string | null, browserLanguages: readonly string[]): SupportedLocale {
  if (isSupportedLocale(stored))
    return stored
  const match = browserLanguages.map(language => language.toLowerCase().split('-')[0]).find(isSupportedLocale)
  return match ?? FALLBACK_LOCALE
}
