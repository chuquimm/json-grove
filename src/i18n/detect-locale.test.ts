import { describe, expect, it } from 'vitest'
import { detectLocale } from './detect-locale.ts'

describe('detectLocale', () => {
  it('prefers the stored choice', () => {
    expect(detectLocale('es', ['en-US'])).toBe('es')
  })

  it('uses the first supported browser language', () => {
    expect(detectLocale(null, ['fr-FR', 'es-PE', 'en'])).toBe('es')
  })

  it('falls back to english', () => {
    expect(detectLocale('xx', ['fr', 'de'])).toBe('en')
  })
})
