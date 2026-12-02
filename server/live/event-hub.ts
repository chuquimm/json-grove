import type { ServerEvent } from '../../contracts/events.ts'

type Listener = (event: ServerEvent) => void

export interface EventHub {
  publish: (event: ServerEvent) => void
  subscribe: (listener: Listener) => () => void
}

export function createEventHub(): EventHub {
  const listeners = new Set<Listener>()
  return {
    publish: event => listeners.forEach(listener => listener(event)),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
