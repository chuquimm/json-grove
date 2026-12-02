import { execFile } from 'node:child_process'
import { join } from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'
import { expect, test } from '@playwright/test'
import { E2E_PORT, E2E_TOKEN } from '../playwright.config.ts'
import { fixturePath } from './open-app.ts'

const execFileAsync = promisify(execFile)
const CLI_ENTRY = join(process.cwd(), 'dist', 'cli', 'main.js')

const TAGLINES: Record<string, string> = {
  en: 'Explore and edit your JSON locally',
  es: 'Explora y edita tus JSON en local',
}

async function runCli(args: string[]): Promise<{ stdout: string, stderr: string, exitCode: number }> {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [CLI_ENTRY, ...args], {
      env: {
        ...process.env,
        JGROVE_TOKEN: E2E_TOKEN,
      },
    })
    return {
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      exitCode: 0,
    }
  }
  catch (error) {
    const failed = error as { stdout?: string, stderr?: string, code?: number }
    return {
      stdout: (failed.stdout ?? '').trim(),
      stderr: (failed.stderr ?? '').trim(),
      exitCode: failed.code ?? 1,
    }
  }
}

test('prints a launch URL for an allowed file and opens cleanly in the browser', async ({ page }, testInfo) => {
  const result = await runCli([
    fixturePath('sample.json'),
    '--port',
    String(E2E_PORT),
    '--no-open',
  ])

  expect(result.exitCode).toBe(0)
  expect(result.stdout).toMatch(new RegExp(`^http://localhost:${E2E_PORT}/#token=${E2E_TOKEN}&file=`))

  await page.goto(result.stdout)
  await expect(page.getByText(TAGLINES[testInfo.project.name]!)).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
})

test('exits 1 and explains JGROVE_ROOTS when target is outside the running server roots', async () => {
  const result = await runCli([
    join(process.cwd(), 'package.json'),
    '--port',
    String(E2E_PORT),
    '--no-open',
  ])

  expect(result.exitCode).toBe(1)
  expect(result.stderr).toContain('JGROVE_ROOTS')
})

test('exits 1 for unsupported file types', async () => {
  const result = await runCli([
    join(process.cwd(), 'AGENTS.md'),
    '--port',
    String(E2E_PORT),
    '--no-open',
  ])

  expect(result.exitCode).toBe(1)
  expect(result.stderr).toContain('.json')
})
