import { describe, expect, it } from 'vitest'
import { isJsonlPath, parseJsonInput } from './parse-json-input.ts'

describe('isJsonlPath', () => {
  it('detects .jsonl extension case-insensitively', () => {
    expect(isJsonlPath('/data/events.jsonl')).toBe(true)
    expect(isJsonlPath('/data/events.JSONL')).toBe(true)
    expect(isJsonlPath('/data/events.json')).toBe(false)
    expect(isJsonlPath(null)).toBe(false)
  })
})

describe('parseJsonInput', () => {
  it('parses standard JSON documents', () => {
    expect(parseJsonInput('{"a": 1, "b": [true]}', false)).toEqual({
      a: 1,
      b: [true],
    })
  })

  it('throws on invalid JSON', () => {
    expect(() => parseJsonInput('{"a": ', false)).toThrow()
    expect(() => parseJsonInput('', false)).toThrow()
  })

  it('parses JSONL lines into an array while skipping blank lines', () => {
    const content = '{"id":1}\n\n  {"id":2}  \r\n{"id":3}\n'
    expect(parseJsonInput(content, true)).toEqual([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ])
  })

  it('returns an empty array for whitespace-only JSONL', () => {
    expect(parseJsonInput('  \n\n  ', true)).toEqual([])
  })

  it('throws when any non-empty JSONL line is invalid', () => {
    expect(() => parseJsonInput('{"id":1}\nnot-json\n{"id":3}', true)).toThrow()
  })
})
