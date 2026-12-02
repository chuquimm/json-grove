import { expect, test } from '@playwright/test'
import { openApp } from './open-app.ts'

const TAGLINES: Record<string, string> = {
  en: 'Explore and edit your JSON locally',
  es: 'Explora y edita tus JSON en local',
}

test('loads in the browser language without CSP violations', async ({ page }, testInfo) => {
  const violations: string[] = []
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy'))
      violations.push(message.text())
  })
  await openApp(page, 'sample.json')
  await expect(page.getByText(TAGLINES[testInfo.project.name]!)).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
  expect(violations).toEqual([])
})

test('switches language and remembers it', async ({ page }) => {
  await openApp(page)
  await page.getByRole('combobox').selectOption('es')
  await expect(page.getByText(TAGLINES.es!)).toBeVisible()
  await page.reload()
  await expect(page.getByText(TAGLINES.es!)).toBeVisible()
})
