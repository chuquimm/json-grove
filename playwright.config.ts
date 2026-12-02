import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

export const E2E_PORT = Number(process.env.JGROVE_E2E_PORT ?? 47625)
export const E2E_TOKEN = 'e2e-token'
export const FIXTURES_DIR = fileURLToPath(new URL('./e2e/fixtures', import.meta.url))

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${E2E_PORT}`, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'en',
      use: { ...devices['Desktop Chrome'], locale: 'en-US' },
    },
    {
      name: 'es',
      use: { ...devices['Desktop Chrome'], locale: 'es-PE' },
    },
  ],
  webServer: process.env.JGROVE_E2E_EXTERNAL
    ? undefined
    : {
        command: 'node dist/server/main.js',
        url: `http://localhost:${E2E_PORT}/api/health`,
        reuseExistingServer: false,
        env: {
          JGROVE_PORT: String(E2E_PORT),
          JGROVE_TOKEN: E2E_TOKEN,
          JGROVE_ROOTS: FIXTURES_DIR,
        },
      },
})
