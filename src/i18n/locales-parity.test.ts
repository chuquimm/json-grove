import { describe, expect, it } from 'vitest'
import { collectMessages } from './collect-messages.ts'
import { localeModules } from './locale-modules.ts'
import { SUPPORTED_LOCALES } from './supported-locales.ts'

function keysOf(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null)
    return [prefix]
  return Object.entries(value).flatMap(([key, child]) => keysOf(child, prefix
    ? `${prefix}.${key}`
    : key)).sort()
}

describe('locale files', () => {
  it('define the same keys for every supported locale', () => {
    const messages = collectMessages(localeModules)
    const [reference, ...others] = SUPPORTED_LOCALES.map(locale => keysOf(messages[locale]))
    for (const keys of others)
      expect(keys).toEqual(reference)
  })
})
