import type { I18nOptions } from 'vue-i18n'

type Messages = NonNullable<I18nOptions['messages']>
export type LocaleModules = Record<string, { default: Record<string, unknown> }>

const LOCALE_FILE_PATTERN = /\/(?<namespace>[\w-]+)\/locales\/(?<locale>[\w-]+)\.json$/

export function collectMessages(modules: LocaleModules): Messages {
  const messages: Record<string, Record<string, unknown>> = {}
  for (const [path, module] of Object.entries(modules)) {
    const groups = LOCALE_FILE_PATTERN.exec(path)?.groups
    if (!groups?.namespace || !groups.locale)
      continue
    const namespace = groups.namespace === 'i18n'
      ? 'app'
      : groups.namespace
    messages[groups.locale] = { ...messages[groups.locale], [namespace]: module.default }
  }
  return messages as Messages
}
