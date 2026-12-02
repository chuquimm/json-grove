export const INITIAL_RECONNECT_DELAY_MS = 1000
export const MAX_RECONNECT_DELAY_MS = 30_000

export function getReconnectDelay(attempt: number): number {
  if (!Number.isFinite(attempt) || attempt <= 0)
    return INITIAL_RECONNECT_DELAY_MS
  const exponent = Math.min(Math.floor(attempt), 10)
  return Math.min(MAX_RECONNECT_DELAY_MS, INITIAL_RECONNECT_DELAY_MS * 2 ** exponent)
}
