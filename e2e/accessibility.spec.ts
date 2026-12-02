import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { openApp } from './open-app.ts'

const EDITOR_LIBRARY = '.jse-main'

test('has no WCAG A/AA violations with a file open', async ({ page }) => {
  await openApp(page, 'sample.json')
  await expect(page.locator(EDITOR_LIBRARY)).toBeVisible()
  const results = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
    ])
    .exclude(EDITOR_LIBRARY)
    .analyze()
  expect(results.violations.map(({ id, nodes }) => ({
    id,
    targets: nodes.map(node => node.target.join(' ')),
  }))).toEqual([])
})
