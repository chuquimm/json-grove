import { describe, expect, it } from 'vitest'
import { readLaunchFragment } from './read-launch-fragment.ts'

describe('readLaunchFragment', () => {
  it('reads token and file from the URL fragment', () => {
    expect(readLaunchFragment('#token=abc&file=%2Ftmp%2Fa.json&dir=%2Ftmp')).toEqual({ token: 'abc', file: '/tmp/a.json', directory: '/tmp' })
  })

  it('returns nulls when the fragment is empty', () => {
    expect(readLaunchFragment('')).toEqual({ token: null, file: null, directory: null })
  })
})
