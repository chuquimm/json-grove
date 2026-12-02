import { describe, expect, it } from 'vitest'
import { decodeJsonl, encodeJsonl, encodeJsonlContent, isJsonlPath } from './jsonl-codec.ts'

describe('jsonl-codec', () => {
  it('detects .jsonl file extensions case-insensitively', () => {
    expect(isJsonlPath('/data/events.jsonl')).toBe(true)
    expect(isJsonlPath('/data/EVENTS.JSONL')).toBe(true)
    expect(isJsonlPath('/data/events.json')).toBe(false)
    expect(isJsonlPath(null)).toBe(false)
  })

  it('decodes lines to a JSON array and preserves trailing newline policy', () => {
    const withNewline = '{"a":1}\n{"b":2}\n'
    const decoded = decodeJsonl(withNewline)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok)
      return

    expect(decoded.trailingNewline).toBe(true)
    expect(encodeJsonl(decoded.items, decoded.trailingNewline)).toBe('{"a":1}\n{"b":2}\n')

    const withoutNewline = '{"a":1}\n{"b":2}'
    const decodedNoNewline = decodeJsonl(withoutNewline)
    expect(decodedNoNewline.ok).toBe(true)
    if (!decodedNoNewline.ok)
      return

    expect(decodedNoNewline.trailingNewline).toBe(false)
    expect(encodeJsonl(decodedNoNewline.items, decodedNoNewline.trailingNewline)).toBe('{"a":1}\n{"b":2}')
  })

  it('ignores empty and whitespace-only lines', () => {
    const raw = '\n  \n{"id":1}\n\n   \t  \n{"id":2}\n\n'
    const decoded = decodeJsonl(raw)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok)
      return

    expect(decoded.items).toHaveLength(2)
    expect(encodeJsonl(decoded.items, decoded.trailingNewline)).toBe('{"id":1}\n{"id":2}\n')

    const empty = decodeJsonl('   \n  ')
    expect(empty.ok).toBe(true)
    if (!empty.ok)
      return

    expect(empty.items).toEqual([])
    expect(empty.text).toBe('[]')
    expect(encodeJsonl(empty.items, empty.trailingNewline)).toBe('')
  })

  it('reports the 1-based line number on invalid lines', () => {
    const raw = '{"ok":true}\n\n{bad json}\n{"never":1}\n'
    const decoded = decodeJsonl(raw)
    expect(decoded.ok).toBe(false)
    if (decoded.ok)
      return

    expect(decoded.line).toBe(3)
    expect(decoded.message.length).toBeGreaterThan(0)
  })

  it('preserves big numbers across decode and encode round trips', () => {
    const raw = '{"id":12345678901234567890,"precise":0.1234567890123456789012345}\n{"id":-99999999999999999999}\n'
    const decoded = decodeJsonl(raw)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok)
      return

    expect(decoded.text).toContain('12345678901234567890')
    expect(decoded.text).toContain('-99999999999999999999')

    const encodedFromJson = encodeJsonlContent({ json: decoded.items }, decoded.trailingNewline)
    expect(encodedFromJson).toEqual({
      ok: true,
      text: raw,
    })

    const encodedFromText = encodeJsonlContent({ text: decoded.text }, decoded.trailingNewline)
    expect(encodedFromText).toEqual({
      ok: true,
      text: raw,
    })
  })

  it('rejects non-array or invalid JSON content when encoding back to JSONL', () => {
    expect(encodeJsonlContent({
      json: { not: 'array' },
    }, true)).toEqual({
      ok: false,
      reason: 'not_array',
    })
    expect(encodeJsonlContent({ text: '{"not":"array"}' }, true)).toEqual({
      ok: false,
      reason: 'not_array',
    })
    expect(encodeJsonlContent({ text: '[invalid' }, true)).toEqual({
      ok: false,
      reason: 'parse_error',
    })
  })
})
