import { defineConfig, devices } from '@playwright/test'

import { playwrightWorkers, sharedDocsPreview } from './playwright.shared.config.js'

const port = process.env.LUMEN_INTERACTIONS_PORT ?? '4324'
const baseURL = `http://127.0.0.1:${port}`

const requestedBrowsers = process.env.LUMEN_INTERACTION_BROWSERS?.split(',')
  .map(browser => browser.trim())
  .filter(Boolean)

const browserNames =
  requestedBrowsers ??
  (process.platform === 'darwin' && !process.env.CI
    ? ['chromium', 'webkit', 'mobile-chromium', 'mobile-webkit']
    : ['chromium', 'firefox', 'webkit', 'mobile-chromium', 'mobile-webkit'])

const browserDevices = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
  'mobile-chromium': devices['Pixel 7'],
  'mobile-webkit': devices['iPhone 15']
} as const

const projects = browserNames.map(name => {
  if (!(name in browserDevices)) {
    throw new Error(`Unsupported LUMEN_INTERACTION_BROWSERS entry: ${name}`)
  }

  const browserName = name as keyof typeof browserDevices

  return {
    name: browserName,
    use: {
      ...browserDevices[browserName],
      launchOptions: { timeout: 15_000 }
    }
  }
})

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  projects,
  grep: /\b(?:Calendar navigates|CodeTabs switches|Combobox filters|DataTable sorts|Dialog opens|Mentions|PhoneInput|Popover navigates|Resizable changes|Select commits|Tabs switches|Toast|Tooltip opens)/,
  reporter: process.env.CI ? 'github' : 'list',
  retries: process.env.CI ? 2 : 0,
  testDir: './tests/a11y',
  testMatch: 'component-interactions.spec.ts',
  workers: playwrightWorkers,
  use: {
    baseURL
  },
  webServer: {
    // The command builds the docs before serving them, which can take more than Playwright's default minute in CI.
    timeout: 240_000,
    command:
      sharedDocsPreview(port) ??
      `pnpm run prepare:docs-browser && LUMEN_DOCS_OUT_DIR=.astro/interactions-dist-${port} pnpm --filter @santi020k/lumen-docs exec astro build && LUMEN_DOCS_OUT_DIR=.astro/interactions-dist-${port} node apps/docs/node_modules/astro/bin/astro.mjs preview --root apps/docs --ignore-lock --host 127.0.0.1 --port ${port}`,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    reuseExistingServer: false,
    url: baseURL
  }
})
