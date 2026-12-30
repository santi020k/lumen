import { defineConfig, devices } from '@playwright/test'

import { playwrightWorkers, sharedDocsPreview } from './playwright.shared.config.js'

const port = process.env.LUMEN_MOTION_PORT ?? '4349'
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }
  ],
  reporter: process.env.CI ? 'github' : 'list',
  testDir: './tests/motion',
  // Software-rendered WebKit needs the runner to itself for reliable animation frames.
  workers: process.env.CI ? 1 : playwrightWorkers,
  use: { baseURL, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: {
    // The command builds the docs before serving them, which can take more than Playwright's default minute in CI.
    timeout: 240_000,
    command:
      sharedDocsPreview(port) ??
      `pnpm run prepare:docs-browser && LUMEN_DOCS_OUT_DIR=.astro/motion-dist-${port} pnpm --filter @santi020k/lumen-docs exec astro build && LUMEN_DOCS_OUT_DIR=.astro/motion-dist-${port} node apps/docs/node_modules/astro/bin/astro.mjs preview --root apps/docs --ignore-lock --host 127.0.0.1 --port ${port}`,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    reuseExistingServer: false,
    url: baseURL
  }
})
