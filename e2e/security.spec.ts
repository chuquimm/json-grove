import type { IncomingHttpHeaders } from 'node:http'
import { request } from 'node:http'
import { expect, test } from '@playwright/test'
import WebSocket from 'ws'
import { E2E_PORT, E2E_TOKEN } from '../playwright.config.ts'
import { fixturePath } from './open-app.ts'

interface RawResponse {
  status: number
  headers: IncomingHttpHeaders
}

function rawRequest(path: string, headers: Record<string, string>, method = 'GET'): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const outgoing = request({
      host: '127.0.0.1',
      port: E2E_PORT,
      path,
      method,
      headers,
    }, (response) => {
      response.resume()
      response.on('end', () => resolve({ status: response.statusCode ?? 0, headers: response.headers }))
    })
    outgoing.on('error', reject)
    outgoing.end()
  })
}

function openSocket(headers: Record<string, string>, protocols: string[]): Promise<'open' | number> {
  return new Promise((resolve) => {
    const socket = new WebSocket(`ws://127.0.0.1:${E2E_PORT}/ws`, protocols, { headers })
    socket.on('open', () => {
      socket.close()
      resolve('open')
    })
    socket.on('unexpected-response', (_request, response) => resolve(response.statusCode ?? 0))
    socket.on('error', () => resolve(0))
  })
}

const validHost = { host: `localhost:${E2E_PORT}` }
const auth = { authorization: `Bearer ${E2E_TOKEN}` }
const fileQuery = (path: string) => `/api/file?path=${encodeURIComponent(path)}`

test.describe('security boundaries', () => {
  test('rejects DNS rebinding hosts on pages and API', async () => {
    expect((await rawRequest('/', { host: `evil.example:${E2E_PORT}` })).status).toBe(403)
    expect((await rawRequest('/api/health', { host: `evil.example:${E2E_PORT}` })).status).toBe(403)
  })

  test('rejects cross-origin API calls even with a valid token', async () => {
    const response = await rawRequest('/api/roots', {
      ...validHost,
      ...auth,
      origin: 'https://evil.example',
    })
    expect(response.status).toBe(403)
    expect(response.headers['access-control-allow-origin']).toBeUndefined()
  })

  test('requires the session token', async () => {
    expect((await rawRequest('/api/roots', validHost)).status).toBe(401)
    expect((await rawRequest('/api/roots', { ...validHost, authorization: 'Bearer wrong' })).status).toBe(401)
  })

  test('blocks traversal outside the allowed root', async () => {
    const response = await rawRequest(fileQuery(fixturePath('../../package.json')), {
      ...validHost,
      ...auth,
    })
    expect(response.status).toBe(403)
  })

  test('serves pages with a strict content security policy', async () => {
    const response = await rawRequest('/', validHost)
    expect(response.headers['content-security-policy']).toContain(`script-src 'self'`)
    expect(response.headers['x-frame-options']).toBe('DENY')
  })

  test('guards the live WebSocket', async () => {
    const origin = `http://localhost:${E2E_PORT}`
    expect(await openSocket({ origin }, ['jgrove', `token.${E2E_TOKEN}`])).toBe('open')
    expect(await openSocket({ origin: 'https://evil.example' }, ['jgrove', `token.${E2E_TOKEN}`])).toBe(403)
    expect(await openSocket({ origin }, ['jgrove', 'token.wrong'])).toBe(401)
    expect(await openSocket({ origin }, ['jgrove'])).toBe(401)
  })
})
