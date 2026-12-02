import { describe, expect, it } from 'vitest'
import { formatFileSize } from './format-file-size.ts'

describe('formatFileSize', () => {
  it('formats zero, negative and non-finite inputs as 0 B', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(-12)).toBe('0 B')
    expect(formatFileSize(Number.NaN)).toBe('0 B')
    expect(formatFileSize(Number.POSITIVE_INFINITY)).toBe('0 B')
  })

  it('formats byte values below 1 KB without decimals', () => {
    expect(formatFileSize(1)).toBe('1 B')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1023)).toBe('1023 B')
  })

  it('formats kilobytes, megabytes and gigabytes cleanly', () => {
    expect(formatFileSize(1024)).toBe('1 KB')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(10 * 1024)).toBe('10 KB')
    expect(formatFileSize(150 * 1024)).toBe('150 KB')
    expect(formatFileSize(1024 * 1024)).toBe('1 MB')
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB')
    expect(formatFileSize(1024 ** 3)).toBe('1 GB')
  })
})
