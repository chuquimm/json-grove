import { describe, expect, it } from 'vitest'
import { buildLaunchUrl } from './build-launch-url.ts'

describe('buildLaunchUrl', () => {
  it('builds a file launch URL with encoded fragment keys', () => {
    const url = buildLaunchUrl({
      port: 47615,
      token: 'secret-token',
      target: { kind: 'file', path: '/tmp/my data/sample.json' },
    })

    expect(url).toBe('http://localhost:47615/#token=secret-token&file=%2Ftmp%2Fmy+data%2Fsample.json')
    const parsed = new URL(url)
    const params = new URLSearchParams(parsed.hash.slice(1))
    expect(params.get('token')).toBe('secret-token')
    expect(params.get('file')).toBe('/tmp/my data/sample.json')
    expect(params.get('dir')).toBeNull()
  })

  it('builds a directory launch URL with the dir fragment key', () => {
    const url = buildLaunchUrl({
      port: 47631,
      token: 'abc_123',
      target: { kind: 'directory', path: '/tmp/projects' },
    })

    expect(url).toBe('http://localhost:47631/#token=abc_123&dir=%2Ftmp%2Fprojects')
    const parsed = new URL(url)
    const params = new URLSearchParams(parsed.hash.slice(1))
    expect(params.get('token')).toBe('abc_123')
    expect(params.get('dir')).toBe('/tmp/projects')
    expect(params.get('file')).toBeNull()
  })
})
