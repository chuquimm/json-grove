export const SUPPORTED_LOCALES = ['en', 'es'] as const
export const FALLBACK_LOCALE = 'en'
export const LOCALE_STORAGE_KEY = 'jgrove.locale'

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

export function isSupportedLocale(value: string | null | undefined): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value ?? '')
}
