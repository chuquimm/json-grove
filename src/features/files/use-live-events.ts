import type { ServerEvent } from '#contracts/events.ts'
import { onUnmounted, readonly, ref } from 'vue'
import { WS_PATH, WS_PROTOCOL, WS_TOKEN_PROTOCOL_PREFIX } from '#contracts/api.ts'
import { readSessionToken } from '../../shared/session/session.ts'
import { useCurrentFile } from '../../shared/state/use-current-file.ts'
import { getReconnectDelay } from './reconnect-backoff.ts'

function parseServerEvent(raw: unknown): ServerEvent | null {
  if (typeof raw !== 'string')
    return null
  try {
    const parsed = JSON.parse(raw) as Partial<ServerEvent> | null
    if (parsed?.type === 'file:changed' && typeof parsed.path === 'string' && typeof parsed.hash === 'string' && typeof parsed.modifiedAt === 'number')
      return parsed as ServerEvent
    if (parsed?.type === 'file:removed' && typeof parsed.path === 'string')
      return parsed as ServerEvent
    return null
  }
  catch {
    return null
  }
}

function buildSocketUrl(): string {
  const protocol = window.location.protocol === 'https:'
    ? 'wss:'
    : 'ws:'
  return `${protocol}//${window.location.host}${WS_PATH}`
}

export function useLiveEvents(onEvent?: (event: ServerEvent) => void) {
  const connected = ref(false)
  const currentFile = useCurrentFile()

  let socket: WebSocket | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let attempt = 0
  let disposed = false

  function scheduleReconnect(): void {
    if (disposed || reconnectTimer !== null)
      return
    const delay = getReconnectDelay(attempt)
    attempt += 1
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      connect()
    }, delay)
  }

  function connect(): void {
    if (disposed)
      return
    const token = readSessionToken()
    if (!token)
      return

    const ws = new WebSocket(buildSocketUrl(), [WS_PROTOCOL, `${WS_TOKEN_PROTOCOL_PREFIX}${token}`])
    socket = ws

    ws.addEventListener('open', () => {
      if (socket !== ws || disposed)
        return
      connected.value = true
      attempt = 0
    })

    ws.addEventListener('message', (message) => {
      const event = parseServerEvent(message.data)
      if (!event)
        return
      if (event.type === 'file:changed')
        void currentFile.handleDiskChange(event.path, event.hash)
      onEvent?.(event)
    })

    ws.addEventListener('close', () => {
      if (socket !== ws)
        return
      socket = null
      connected.value = false
      scheduleReconnect()
    })

    ws.addEventListener('error', () => {
      ws.close()
    })
  }

  connect()

  onUnmounted(() => {
    disposed = true
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (socket) {
      socket.close()
      socket = null
    }
    connected.value = false
  })

  return {
    connected: readonly(connected),
  }
}
