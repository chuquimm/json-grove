import type { LocaleModules } from './collect-messages.ts'

export const localeModules: LocaleModules = import.meta.glob(['../**/locales/*.json'], { eager: true })
