import type { IncomingMessage, Server } from 'node:http'
import type { Duplex } from 'node:stream'
import type { ServerConfig } from '../config.ts'
import type { EventHub } from './event-hub.ts'
import { WebSocket, WebSocketServer } from 'ws'
import { WS_PATH, WS_PROTOCOL, WS_TOKEN_PROTOCOL_PREFIX } from '../../contracts/api.ts'
import { buildAllowedHosts, buildAllowedOrigins, isAllowedRequest } from '../security/allowed-hosts.ts'
import { tokensMatch } from '../security/token.ts'

const MAX_CLIENTS = 16

function readToken(request: IncomingMessage): string | undefined {
  const protocols = (request.headers['sec-websocket-protocol'] ?? '').split(',').map(value => value.trim())
  return protocols.find(value => value.startsWith(WS_TOKEN_PROTOCOL_PREFIX))?.slice(WS_TOKEN_PROTOCOL_PREFIX.length)
}

function reject(socket: Duplex, status: number): void {
  socket.end(`HTTP/1.1 ${status} Rejected\r\nConnection: close\r\n\r\n`)
}

export function attachSocketServer(server: Server, config: ServerConfig, hub: EventHub): WebSocketServer {
  const hosts = buildAllowedHosts(config.allowedPorts)
  const origins = buildAllowedOrigins(config.allowedPorts)
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    handleProtocols: protocols => (protocols.has(WS_PROTOCOL)
      ? WS_PROTOCOL
      : false),
  })

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url ?? '/', 'http://localhost')
    if (url.pathname !== WS_PATH)
      return reject(socket, 404)
    if (isAllowedRequest({ host: request.headers.host, origin: request.headers.origin }, hosts, origins) !== 'ok')
      return reject(socket, 403)
    if (!tokensMatch(config.token, readToken(request)))
      return reject(socket, 401)
    if (sockets.clients.size >= MAX_CLIENTS)
      return reject(socket, 503)
    sockets.handleUpgrade(request, socket, head, (client) => {
      const unsubscribe = hub.subscribe((event) => {
        if (client.readyState === WebSocket.OPEN)
          client.send(JSON.stringify(event))
      })
      client.on('message', () => client.close(1008))
      client.on('close', unsubscribe)
    })
  })

  return sockets
}
