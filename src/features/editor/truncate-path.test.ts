import { describe, expect, it } from 'vitest'
import { truncatePathMiddle } from './truncate-path.ts'

describe('truncatePathMiddle', () => {
  it('returns short paths unchanged', () => {
    expect(truncatePathMiddle('/short/file.json', 56)).toBe('/short/file.json')
  })

  it('truncates long paths in the middle while preserving start and filename', () => {
    const path = '/very/long/nested/directory/structure/for/testing/sample-config.json'
    const truncated = truncatePathMiddle(path, 36)
    expect(truncated.length).toBe(36)
    expect(truncated).toContain('…')
    expect(truncated.startsWith('/very/')).toBe(true)
    expect(truncated.endsWith('sample-config.json')).toBe(true)
  })
})
