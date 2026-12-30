import { defineConfig, devices } from '@playwright/test'

import { docsVisualWorkers, sharedDocsPreview } from './playwright.shared.config.js'

const port = process.env.LUMEN_VISUAL_PORT ?? '4322'
const baseURL = `http://127.0.0.1:${port}`

/**
 * Visual regression suite for the docs component gallery.
 * First run: pnpm exec playwright install chromium && pnpm run test:visual:update
 */
export default defineConfig({
  expect: {
    // A full-page capture of a long docs page can take more than the default five seconds on the
    // macOS CI runner, and with every core busy it has taken more than 15. The limit sets only how
    // long Playwright waits; a page that differs from its baseline still fails, just later.
    timeout: 30_000,
    toHaveScreenshot: {
      animations: 'disabled',
      maxDiffPixelRatio: 0.02
    }
  },
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  maxFailures: process.env.CI ? 10 : 0,
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  reporter: process.env.CI ? 'github' : 'list',
  retries: 1,
  // The screenshots live in santi020k/lumen-visual-baselines at the commit tests/visual/baselines.json
  // pins. `pnpm run test:visual` fetches them into .visual-baselines first.
  snapshotDir: './.visual-baselines/tests/visual',
  testDir: './tests/visual',
  // Room for page setup plus a slow capture on a busy macOS runner.
  timeout: 60_000,
  workers: docsVisualWorkers,
  use: {
    baseURL
  },
  webServer: {
    command:
      sharedDocsPreview(port) ??
      `LUMEN_DOCS_OUT_DIR=.astro/visual-dist-${port} node apps/docs/node_modules/astro/bin/astro.mjs preview --root apps/docs --ignore-lock --host 127.0.0.1 --port ${port}`,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    reuseExistingServer: false,
    url: baseURL
  }
})
