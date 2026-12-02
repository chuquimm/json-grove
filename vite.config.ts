import process from 'node:process'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

const serverPort = Number(process.env.JGROVE_PORT ?? 47615)
const serverUrl = `http://127.0.0.1:${serverPort}`

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '#contracts': fileURLToPath(new URL('./contracts', import.meta.url)),
    },
  },
  build: { outDir: 'dist/web', emptyOutDir: true, assetsInlineLimit: 0 },
  server: {
    host: '127.0.0.1',
    port: serverPort + 1,
    strictPort: true,
    proxy: {
      '/api': serverUrl,
      '/ws': { target: serverUrl, ws: true },
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'web',
          environment: 'happy-dom',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['server/**/*.test.ts', 'cli/**/*.test.ts', 'contracts/**/*.test.ts'],
        },
      },
    ],
  },
})
