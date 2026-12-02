import { describe, expect, it } from 'vitest'
import { collectMessages } from './collect-messages.ts'

describe('collectMessages', () => {
  it('namespaces messages by the folder that owns the locales directory', () => {
    const messages = collectMessages({
      '../app/locales/en.json': {
        default: { title: 'Grove' },
      },
      '../features/editor/locales/en.json': {
        default: { save: 'Save' },
      },
      '../features/editor/locales/es.json': {
        default: { save: 'Guardar' },
      },
    })
    expect(messages).toEqual({
      en: {
        app: { title: 'Grove' },
        editor: { save: 'Save' },
      },
      es: {
        editor: { save: 'Guardar' },
      },
    })
  })
})
