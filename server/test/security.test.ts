import { readFile, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hashContent } from '../files/hash-content.ts'
import { createTestApp, TEST_PORT } from './create-test-app.ts'

const fileUrl = (path: string) => `/api/file?path=${encodeURIComponent(path)}`

describe('request guard', () => {
  it('rejects foreign Host headers used by DNS rebinding', async () => {
    const { request } = await createTestApp()
    const response = await request('/api/health', {
      headers: { host: `evil.example:${TEST_PORT}` },
    })
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({ error: 'forbidden_host' })
  })

  it('rejects cross-origin requests', async () => {
    const { request } = await createTestApp()
    const response = await request('/api/roots', {
      headers: { origin: 'https://evil.example' },
    })
    expect(response.status).toBe(403)
  })

  it('never sends CORS headers', async () => {
    const { request } = await createTestApp()
    const response = await request('/api/health', {
      headers: { origin: `http://localhost:${TEST_PORT}` },
    })
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
    expect(response.headers.get('content-security-policy')).toContain(`default-src 'self'`)
  })
})

describe('auth guard', () => {
  it('allows health without a token', async () => {
    const { request } = await createTestApp()
    expect((await request('/api/health', {
      headers: { authorization: '' },
    })).status).toBe(200)
  })

  it('rejects missing or wrong tokens', async () => {
    const { request } = await createTestApp()
    expect((await request('/api/roots', {
      headers: { authorization: '' },
    })).status).toBe(401)
    expect((await request('/api/roots', {
      headers: { authorization: 'Bearer nope' },
    })).status).toBe(401)
  })
})

describe('filesystem boundaries', () => {
  it('reads files inside the root as raw text', async () => {
    const { request, root } = await createTestApp()
    const response = await request(fileUrl(join(root, 'data.json')))
    expect(response.status).toBe(200)
    expect(((await response.json()) as { content: string }).content).toContain('12345678901234567890')
  })

  it('blocks traversal outside the root', async () => {
    const { request, root, outside } = await createTestApp()
    const response = await request(fileUrl(join(root, '..', outside.split('/').pop()!, 'secret.json')))
    expect(response.status).toBe(403)
  })

  it('blocks symlinks that escape the root', async () => {
    const { request, root, outside } = await createTestApp()
    await symlink(join(outside, 'secret.json'), join(root, 'link.json'))
    expect((await request(fileUrl(join(root, 'link.json')))).status).toBe(403)
  })

  it('rejects relative paths, NUL bytes and unsupported extensions', async () => {
    const { request, root } = await createTestApp()
    await writeFile(join(root, 'notes.txt'), 'hi')
    expect((await request(fileUrl('data.json'))).status).toBe(400)
    expect((await request(fileUrl(`${root}/data.json\0`))).status).toBe(400)
    expect((await request(fileUrl(join(root, 'notes.txt')))).status).toBe(415)
  })

  it('rejects files above the size limit', async () => {
    const { request, root } = await createTestApp()
    await writeFile(join(root, 'big.json'), JSON.stringify({
      data: 'x'.repeat(2048),
    }))
    expect((await request(fileUrl(join(root, 'big.json')))).status).toBe(413)
  })
})

describe('saving', () => {
  const save = (body: unknown) => ({
    method: 'PUT',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })

  it('writes atomically and keeps a backup', async () => {
    const { request, root } = await createTestApp()
    const path = join(root, 'data.json')
    const original = await readFile(path, 'utf8')
    const response = await request('/api/file', save({
      path,
      content: '{"name":"new"}',
      baseHash: hashContent(original),
    }))
    expect(response.status).toBe(200)
    expect(await readFile(path, 'utf8')).toBe('{"name":"new"}')
    expect(await readFile(`${path}.bak`, 'utf8')).toBe(original)
  })

  it('rejects stale saves with a conflict', async () => {
    const { request, root } = await createTestApp()
    const path = join(root, 'data.json')
    const response = await request('/api/file', save({ path, content: '{}', baseHash: 'stale' }))
    expect(response.status).toBe(409)
  })

  it('rejects invalid JSON and leaves the file untouched', async () => {
    const { request, root } = await createTestApp()
    const path = join(root, 'data.json')
    const original = await readFile(path, 'utf8')
    const response = await request('/api/file', save({
      path,
      content: '{broken',
      baseHash: hashContent(original),
    }))
    expect(response.status).toBe(422)
    expect(await readFile(path, 'utf8')).toBe(original)
  })

  it('requires a JSON content type', async () => {
    const { request, root } = await createTestApp()
    const response = await request('/api/file', {
      method: 'PUT',
      body: JSON.stringify({
        path: join(root, 'data.json'),
      }),
      headers: { 'content-type': 'text/plain' },
    })
    expect(response.status).toBe(400)
  })
})
