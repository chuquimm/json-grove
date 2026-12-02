import { describe, expect, it } from 'vitest'
import { getReconnectDelay, INITIAL_RECONNECT_DELAY_MS, MAX_RECONNECT_DELAY_MS } from './reconnect-backoff.ts'

describe('getReconnectDelay', () => {
  it('doubles from 1 s up to 30 s', () => {
    expect(getReconnectDelay(0)).toBe(INITIAL_RECONNECT_DELAY_MS)
    expect(getReconnectDelay(1)).toBe(2000)
    expect(getReconnectDelay(2)).toBe(4000)
    expect(getReconnectDelay(3)).toBe(8000)
    expect(getReconnectDelay(4)).toBe(16_000)
    expect(getReconnectDelay(5)).toBe(MAX_RECONNECT_DELAY_MS)
    expect(getReconnectDelay(6)).toBe(MAX_RECONNECT_DELAY_MS)
    expect(getReconnectDelay(100)).toBe(MAX_RECONNECT_DELAY_MS)
  })

  it('clamps invalid or negative attempts to the initial delay', () => {
    expect(getReconnectDelay(-1)).toBe(INITIAL_RECONNECT_DELAY_MS)
    expect(getReconnectDelay(Number.NaN)).toBe(INITIAL_RECONNECT_DELAY_MS)
  })
})
