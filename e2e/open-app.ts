import type { Page } from '@playwright/test'
import { join } from 'node:path'
import { E2E_TOKEN, FIXTURES_DIR } from '../playwright.config.ts'

export function fixturePath(name: string): string {
  return join(FIXTURES_DIR, name)
}

export async function openApp(page: Page, file?: string): Promise<void> {
  const params = new URLSearchParams({ token: E2E_TOKEN })
  if (file)
    params.set('file', fixturePath(file))
  await page.goto(`/#${params}`)
}
