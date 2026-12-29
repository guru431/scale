import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

// Prefer a project-local Chromium when the machine shares its browser cache between projects.
if (existsSync('node_modules/playwright-core/.local-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH ??= '0'

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  workers: 3,
  expect: { timeout: 10000 },
  use: {
    browserName: 'chromium', baseURL: 'http://127.0.0.1:4175', locale: 'ru-RU', timezoneId: 'Europe/Moscow',
    viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  },
  webServer: {
    // Both previews only serve dist. The interactive preview can keep its own port.
    command: 'npm run preview -- --port 4175 --bypass-lock',
    url: 'http://127.0.0.1:4175/',
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
