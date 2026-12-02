import { expect, test } from '@playwright/test'
import { openApp } from './open-app.ts'

interface LocaleCopy {
  panelRegion: string
  mixedTypes: string
  optional: string
  alwaysNull: string
  present50: string
  present100: string
  present33: string
  records3: string
  invalidTitle: string
  emptyState: string
}

const COPY: Record<string, LocaleCopy> = {
  en: {
    panelRegion: 'Data profile',
    mixedTypes: 'Mixed types',
    optional: 'Optional',
    alwaysNull: 'Always null',
    present50: '50% present',
    present100: '100% present',
    present33: '33% present',
    records3: '3 records',
    invalidTitle: 'Cannot profile invalid JSON',
    emptyState: 'Open a JSON or JSONL file to inspect its structure.',
  },
  es: {
    panelRegion: 'Perfil de datos',
    mixedTypes: 'Tipos mixtos',
    optional: 'Opcional',
    alwaysNull: 'Siempre null',
    present50: '50% presente',
    present100: '100% presente',
    present33: '33% presente',
    records3: '3 registros',
    invalidTitle: 'No se puede perfilar un JSON inválido',
    emptyState: 'Abre un archivo JSON o JSONL para inspeccionar su estructura.',
  },
}

test('profiles nested JSON fixtures with presence %, mixed-types warning, and expandable examples', async ({ page }, testInfo) => {
  const copy = COPY[testInfo.project.name]!
  const cspViolations: string[] = []
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy'))
      cspViolations.push(message.text())
  })

  await openApp(page, 'profile-records.json')

  const panel = page.getByRole('complementary', { name: copy.panelRegion })

  const scoreRow = panel.locator('li[data-field-path="items[].score"]')
  await expect(scoreRow).toBeVisible()
  await expect(scoreRow).toContainText(copy.present100)
  await expect(scoreRow).toContainText(copy.mixedTypes)

  const noteRow = panel.locator('li[data-field-path="items[].note"]')
  await expect(noteRow).toBeVisible()
  await expect(noteRow).toContainText(copy.present50)
  await expect(noteRow).toContainText(copy.optional)

  const deprecatedRow = panel.locator('li[data-field-path="items[].deprecated"]')
  await expect(deprecatedRow).toBeVisible()
  await expect(deprecatedRow).toContainText(copy.alwaysNull)

  const tagsItemRow = panel.locator('li[data-field-path="items[].tags[]"]')
  await expect(tagsItemRow).toBeVisible()
  await tagsItemRow.locator('button[aria-expanded]').click()
  await expect(tagsItemRow).toContainText('"fast"')
  await expect(tagsItemRow).toContainText('$.items[*].tags[*]')

  await panel.locator('#profile-filter').fill('items[].score')
  await expect(panel.locator('li[data-field-path]')).toHaveCount(1)
  await expect(scoreRow).toBeVisible()

  expect(cspViolations).toEqual([])
})

test('profiles JSONL files with record count, optional fields, and mixed-types warning', async ({ page }, testInfo) => {
  const copy = COPY[testInfo.project.name]!
  await openApp(page, 'profile-events.jsonl')

  const panel = page.getByRole('complementary', { name: copy.panelRegion })
  await expect(panel).toContainText(copy.records3)

  const tokensRow = panel.locator('li[data-field-path="[].tokens"]')
  await expect(tokensRow).toBeVisible()
  await expect(tokensRow).toContainText(copy.mixedTypes)

  const modelRow = panel.locator('li[data-field-path="[].model"]')
  await expect(modelRow).toBeVisible()
  await expect(modelRow).toContainText(copy.present33)
  await expect(modelRow).toContainText(copy.optional)
})

test('shows empty state when no file is open', async ({ page }, testInfo) => {
  const copy = COPY[testInfo.project.name]!

  await openApp(page)
  const panel = page.getByRole('complementary', { name: copy.panelRegion })
  await expect(panel).toContainText(copy.emptyState)
})

test('shows invalid JSON state for malformed files', async ({ page }, testInfo) => {
  const copy = COPY[testInfo.project.name]!

  await openApp(page, 'profile-invalid.json')
  const panel = page.getByRole('complementary', { name: copy.panelRegion })
  await expect(panel).toContainText(copy.invalidTitle)
})
