// Capture real desktop and mobile product views for the homepage social image.
// Run against the docs dev server; this does not build the application.
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'
import sharp from 'sharp'

const output = new URL('../src/assets/og/', import.meta.url)
const base = process.env.LUMEN_OG_PREVIEW_URL ?? 'http://localhost:4321/'
const captures = [
  {
    name: 'home-desktop.webp',
    pathname: '/',
    viewport: { width: 1100, height: 1400 },
    deviceScaleFactor: 2,
    selector: '.home-workbench'
  },
  {
    name: 'home-mobile.webp',
    pathname: '/templates/commerce-dashboard',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3
  }
]
const browser = await chromium.launch({ channel: process.env.LUMEN_OG_PREVIEW_CHANNEL || undefined })

try {
  await mkdir(output, { recursive: true })
  for (const capture of captures) {
    const context = await browser.newContext({
      colorScheme: 'light',
      deviceScaleFactor: capture.deviceScaleFactor,
      reducedMotion: 'reduce',
      viewport: capture.viewport
    })
    await context.addInitScript(() => localStorage.setItem('lumen-theme', 'lumen-light'))
    const page = await context.newPage()
    const response = await page.goto(new URL(capture.pathname, base).href, { waitUntil: 'load' })
    if (response?.status() !== 200) throw new Error(`Docs preview returned HTTP ${response?.status()}`)
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
    await page.addStyleTag({ content: '.docs-preview-toolbar, astro-dev-toolbar { display: none !important; }' })
    await page.evaluate(() => document.fonts.ready)
    const theme = await page.locator('html').getAttribute('data-theme')
    if (theme !== 'lumen-light') throw new Error(`Expected Lumen light, received ${theme}`)
    let screenshot
    if (capture.selector) {
      const element = page.locator(capture.selector)
      await element.scrollIntoViewIfNeeded()
      screenshot = await element.screenshot({ animations: 'disabled' })
    } else {
      await page.evaluate(() => window.scrollTo(0, 0))
      screenshot = await page.screenshot({ animations: 'disabled' })
    }
    await sharp(screenshot)
      .webp({ lossless: true })
      .toFile(fileURLToPath(new URL(capture.name, output)))
    await context.close()
    process.stdout.write(`Captured ${capture.name} at ${capture.deviceScaleFactor}× resolution.\n`)
  }
} finally {
  await browser.close()
}
