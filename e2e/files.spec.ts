import { randomUUID } from 'node:crypto'
import { rm, writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { fixturePath, openApp } from './open-app.ts'

const CONNECTED_LABELS: Record<string, string> = {
  en: 'Live updates on',
  es: 'Actualización en vivo',
}

test('opens sample.json from the sidebar', async ({ page }, testInfo) => {
  await openApp(page)

  const liveStatus = page.getByRole('status')
  await expect(liveStatus).toContainText(CONNECTED_LABELS[testInfo.project.name]!)

  const sampleButton = page.getByRole('button', { name: /sample\.json/ })
  await expect(sampleButton).toBeVisible()

  const responsePromise = page.waitForResponse(
    res => res.url().includes('/api/file') && res.url().includes('sample.json') && res.status() === 200,
  )
  await sampleButton.click()

  const response = await responsePromise
  const payload = await response.json() as { content: string }
  expect(payload.content).toContain('"name":"grove"')
  await expect(sampleButton).toHaveAttribute('aria-current', 'true')
})

test('reloads the open file live when rewritten on disk', async ({ page }, testInfo) => {
  const fileName = `tmp-live-${randomUUID()}.json`
  const filePath = fixturePath(fileName)
  const initialContent = '{"status":"initial","count":1}\n'
  const updatedContent = '{"status":"updated","count":2}\n'

  await writeFile(filePath, initialContent)

  try {
    const wsPromise = page.waitForEvent('websocket', ws => ws.url().endsWith('/ws'))
    await openApp(page)
    const ws = await wsPromise

    await expect(page.getByRole('status')).toContainText(CONNECTED_LABELS[testInfo.project.name]!)

    const fileButton = page.getByRole('button', {
      name: new RegExp(fileName),
    })
    await expect(fileButton).toBeVisible()

    const initialLoad = page.waitForResponse(
      res => res.url().includes('/api/file') && res.url().includes(fileName) && res.status() === 200,
    )
    await fileButton.click()
    await initialLoad
    await expect(fileButton).toHaveAttribute('aria-current', 'true')

    let reloads = 0
    page.on('load', () => {
      reloads += 1
    })
    // Allow chokidar to finish attaching its native watcher after GET /api/file tracks the path.
    await page.waitForTimeout(200)

    const wsChangeEvent = new Promise<{ type: string, path: string }>((resolve) => {
      ws.on('framereceived', (frame) => {
        if (typeof frame.payload !== 'string')
          return
        const event = JSON.parse(frame.payload) as { type?: string, path?: string }
        if (event.type === 'file:changed' && event.path?.endsWith(fileName))
          resolve({ type: event.type, path: event.path })
      })
    })

    const liveReloadResponse = page.waitForResponse(async (res) => {
      if (!res.url().includes('/api/file') || !res.url().includes(fileName) || res.status() !== 200)
        return false
      const body = await res.json() as { content?: string }
      return body.content === updatedContent
    })

    await writeFile(filePath, updatedContent)

    const [event, reloadResponse] = await Promise.all([wsChangeEvent, liveReloadResponse])
    expect(event.type).toBe('file:changed')
    expect((await reloadResponse.json() as { content: string }).content).toBe(updatedContent)
    expect(reloads).toBe(0)
  }
  finally {
    await rm(filePath, { force: true })
  }
})
