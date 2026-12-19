import { defineConfig, devices } from '@playwright/test'

import { playwrightWorkers } from './playwright.shared.config.js'

const port = process.env.LUMEN_FRAMEWORK_VISUAL_PORT ?? '4330'
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      maxDiffPixelRatio: 0.02
    }
  },
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  reporter: process.env.CI ? 'github' : 'list',
  retries: 0,
  // The screenshots live in santi020k/lumen-visual-baselines at the commit tests/visual/baselines.json
  // pins. `pnpm run test:framework-visual` fetches them into .visual-baselines first.
  snapshotDir: './.visual-baselines/tests/frameworks',
  testDir: './tests/frameworks',
  testMatch: 'framework-visual-hosts.spec.ts',
  workers: playwrightWorkers,
  use: {
    baseURL
  },
  webServer: {
    timeout: 240_000,
    command: `node apps/next-smoke/node_modules/next/dist/bin/next start apps/next-smoke --hostname 127.0.0.1 --port ${port}`,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    reuseExistingServer: false,
    url: baseURL
  }
})
