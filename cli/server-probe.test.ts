import { describe, expect, it } from 'vitest'
import { isPathInsideRoots } from './server-probe.ts'

describe('isPathInsideRoots', () => {
  it('returns true when target equals or is nested inside a root', () => {
    expect(isPathInsideRoots('/workspace/dev', ['/workspace/dev'])).toBe(true)
    expect(isPathInsideRoots('/workspace/dev/app/data.json', ['/workspace/dev'])).toBe(true)
  })

  it('returns false when target is outside all roots or only shares a prefix', () => {
    expect(isPathInsideRoots('/workspace/dev-other/data.json', ['/workspace/dev'])).toBe(false)
    expect(isPathInsideRoots('/etc/hosts', ['/workspace/dev', '/tmp'])).toBe(false)
  })
})
