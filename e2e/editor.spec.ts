import { randomBytes } from 'node:crypto'
import { copyFile, readFile, rm } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { fixturePath, openApp } from './open-app.ts'

const UNSAVED_LABELS: Record<string, string> = {
  en: 'Unsaved changes',
  es: 'Cambios sin guardar',
}

const SAVE_LABELS: Record<string, string> = {
  en: 'Save',
  es: 'Guardar',
}

test.describe('editor', () => {
  let tempFileName = ''

  test.beforeEach(async () => {
    tempFileName = `tmp-editor-${randomBytes(4).toString('hex')}.json`
    await copyFile(fixturePath('sample.json'), fixturePath(tempFileName))
  })

  test.afterEach(async () => {
    if (!tempFileName)
      return
    const path = fixturePath(tempFileName)
    await rm(path, { force: true })
    await rm(`${path}.bak`, { force: true })
  })

  test('edits in text mode, saves with shortcut, and updates dirty indicator', async ({ page }, testInfo) => {
    const locale = testInfo.project.name
    const unsavedIndicator = page.getByText(UNSAVED_LABELS[locale]!)
    const saveButton = page.getByRole('button', { name: SAVE_LABELS[locale]! })

    await openApp(page, tempFileName)

    await expect(page.getByTitle(fixturePath(tempFileName))).toBeVisible()
    await expect(unsavedIndicator).toBeHidden()
    await expect(saveButton).toBeDisabled()

    await page.getByRole('button', { name: 'text', exact: true }).click()

    const codeEditor = page.locator('.cm-content')
    await expect(codeEditor).toBeVisible()
    await codeEditor.click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.insertText('{"name":"edited-grove","items":[{"id":1,"tags":["a"]}]}')

    await expect(unsavedIndicator).toBeVisible()
    await expect(saveButton).toBeEnabled()

    await page.keyboard.press('ControlOrMeta+s')

    await expect(unsavedIndicator).toBeHidden()
    await expect(saveButton).toBeDisabled()

    const savedOnDisk = await readFile(fixturePath(tempFileName), 'utf8')
    expect(JSON.parse(savedOnDisk)).toEqual({
      name: 'edited-grove',
      items: [
        {
          id: 1,
          tags: ['a'],
        },
      ],
    })
  })

  test('warns before leaving with unsaved changes only', async ({ page }, testInfo) => {
    const dialogs: string[] = []
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.type())
      await dialog.dismiss()
    })

    await openApp(page, tempFileName)
    await expect(page.getByTitle(fixturePath(tempFileName))).toBeVisible()
    await page.close({ runBeforeUnload: true })
    expect(dialogs).toEqual([])

    const dirtyPage = await page.context().newPage()
    dirtyPage.on('dialog', async (dialog) => {
      dialogs.push(dialog.type())
      await dialog.dismiss()
    })
    await openApp(dirtyPage, tempFileName)
    await dirtyPage.getByRole('button', { name: 'text', exact: true }).click()
    await dirtyPage.locator('.cm-content').click()
    await dirtyPage.keyboard.insertText(' ')
    await dirtyPage.keyboard.press('ControlOrMeta+a')
    await dirtyPage.keyboard.insertText('{"name":"unsaved"}')
    await expect(dirtyPage.getByText(UNSAVED_LABELS[testInfo.project.name]!)).toBeVisible()
    await dirtyPage.close({ runBeforeUnload: true })
    await expect.poll(() => dialogs).toEqual(['beforeunload'])
  })

  test('disables save while text mode content is invalid', async ({ page }, testInfo) => {
    const locale = testInfo.project.name
    const saveButton = page.getByRole('button', { name: SAVE_LABELS[locale]! })

    await openApp(page, tempFileName)
    await page.getByRole('button', { name: 'text', exact: true }).click()

    const codeEditor = page.locator('.cm-content')
    await expect(codeEditor).toBeVisible()
    await codeEditor.click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.insertText('{invalid json')

    await expect(saveButton).toBeDisabled()
  })

  test('shows the empty state command when no file is open', async ({ page }) => {
    await openApp(page)
    const command = page.locator('code', { hasText: 'jgrove file.json' })
    await expect(command).toBeVisible()
  })
})
