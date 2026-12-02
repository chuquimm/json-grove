import type { AddressInfo } from 'node:net'
import type { ServerEvent } from '../../contracts/events.ts'
import type { ServerConfig } from '../config.ts'
import { createServer } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { WebSocket } from 'ws'
import { WS_PATH, WS_PROTOCOL, WS_TOKEN_PROTOCOL_PREFIX } from '../../contracts/api.ts'
import { createEventHub } from './event-hub.ts'
import { attachSocketServer } from './socket-server.ts'

const TOKEN = 'test-socket-token'

function expectRejectedUpgrade(
  url: string,
  protocols: string | string[],
  headers: Record<string, string> = {},
): Promise<number> {
  return new Promise((resolve, reject) => {
    const client = new WebSocket(url, protocols, { headers })
    client.once('open', () => {
      client.close()
      reject(new Error('Expected WebSocket upgrade to be rejected, but it opened'))
    })
    client.once('unexpected-response', (_req, res) => {
      res.resume()
      resolve(res.statusCode ?? 0)
    })
    client.once('error', (error) => {
      reject(error)
    })
  })
}

function openClient(
  url: string,
  protocols: string[],
  headers: Record<string, string> = {},
): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const client = new WebSocket(url, protocols, { headers })
    client.once('open', () => resolve(client))
    client.once('unexpected-response', (_req, res) => {
      res.resume()
      reject(new Error(`Unexpected HTTP status ${res.statusCode}`))
    })
    client.once('error', reject)
  })
}

function nextMessage(client: WebSocket): Promise<ServerEvent> {
  return new Promise((resolve, reject) => {
    client.once('message', (data) => {
      resolve(JSON.parse(data.toString()) as ServerEvent)
    })
    client.once('error', reject)
  })
}

describe('attachSocketServer', () => {
  const cleanups: Array<() => Promise<void>> = []

  afterEach(async () => {
    while (cleanups.length > 0)
      await cleanups.pop()!()
  })

  async function startServer() {
    const server = createServer()
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address() as AddressInfo
    const config: ServerConfig = {
      host: '127.0.0.1',
      port,
      allowedPorts: [port],
      roots: ['/tmp'],
      token: TOKEN,
      maxBytes: 1024,
      poll: false,
      webDir: '/tmp',
    }
    const hub = createEventHub()
    const wss = attachSocketServer(server, config, hub)
    const openClients: WebSocket[] = []

    cleanups.push(async () => {
      for (const client of openClients)
        client.terminate()
      await new Promise<void>(resolve => wss.close(() => resolve()))
      await new Promise<void>(resolve => server.close(() => resolve()))
    })

    return {
      port,
      hub,
      wsUrl: `ws://127.0.0.1:${port}${WS_PATH}`,
      validProtocols: [WS_PROTOCOL, `${WS_TOKEN_PROTOCOL_PREFIX}${TOKEN}`],
      validOrigin: `http://localhost:${port}`,
      trackClient: (client: WebSocket) => {
        openClients.push(client)
        return client
      },
    }
  }

  it('rejects a wrong Host header', async () => {
    const { port, wsUrl, validProtocols, validOrigin } = await startServer()
    const status = await expectRejectedUpgrade(wsUrl, validProtocols, {
      host: `evil.example:${port}`,
      origin: validOrigin,
    })
    expect(status).toBe(403)
  })

  it('rejects a wrong Origin header', async () => {
    const { wsUrl, validProtocols } = await startServer()
    const status = await expectRejectedUpgrade(wsUrl, validProtocols, {
      origin: 'https://evil.example',
    })
    expect(status).toBe(403)
  })

  it('rejects a missing token subprotocol', async () => {
    const { wsUrl, validOrigin } = await startServer()
    const status = await expectRejectedUpgrade(wsUrl, [WS_PROTOCOL], {
      origin: validOrigin,
    })
    expect(status).toBe(401)
  })

  it('rejects a wrong token subprotocol', async () => {
    const { wsUrl, validOrigin } = await startServer()
    const status = await expectRejectedUpgrade(
      wsUrl,
      [WS_PROTOCOL, `${WS_TOKEN_PROTOCOL_PREFIX}wrong-token`],
      { origin: validOrigin },
    )
    expect(status).toBe(401)
  })

  it('rejects requests to unexpected paths', async () => {
    const { port, validProtocols, validOrigin } = await startServer()
    const status = await expectRejectedUpgrade(
      `ws://127.0.0.1:${port}/other`,
      validProtocols,
      { origin: validOrigin },
    )
    expect(status).toBe(404)
  })

  it('accepts a valid client and delivers published events', async () => {
    const { hub, wsUrl, validProtocols, validOrigin, trackClient } = await startServer()
    const client = trackClient(await openClient(wsUrl, validProtocols, { origin: validOrigin }))
    expect(client.protocol).toBe(WS_PROTOCOL)

    const changed: ServerEvent = {
      type: 'file:changed',
      path: '/tmp/sample.json',
      hash: 'abc123',
      modifiedAt: 1700000000000,
    }
    const firstMessage = nextMessage(client)
    hub.publish(changed)
    expect(await firstMessage).toEqual(changed)

    const removed: ServerEvent = {
      type: 'file:removed',
      path: '/tmp/sample.json',
    }
    const secondMessage = nextMessage(client)
    hub.publish(removed)
    expect(await secondMessage).toEqual(removed)
  })

  it('closes the connection with policy violation when client sends data', async () => {
    const { wsUrl, validProtocols, validOrigin, trackClient } = await startServer()
    const client = trackClient(await openClient(wsUrl, validProtocols, { origin: validOrigin }))
    const closeCode = new Promise<number>(resolve => client.once('close', code => resolve(code)))
    client.send('unexpected')
    expect(await closeCode).toBe(1008)
  })
})
