import { homedir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

/**
 * Cached full-Chromium binary (chromium-1148). Playwright 1.65 defaults
 * to the headless-shell build, which is not in the cache, so the full
 * Chromium is used instead — no browser download is needed.
 */
const cachedChromium = join(
  homedir(),
  '.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
)

/**
 * Playwright E2E configuration (Phase 5).
 *
 * Runs against the production build served by `vite preview` on
 * http://localhost:4173. Headless Chromium only; the browser binary
 * comes from the Playwright cache (~/.cache/ms-playwright) and is
 * never committed.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH ?? cachedChromium,
    },
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
})
