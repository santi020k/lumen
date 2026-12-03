// Capture the complete responsive workbench for the homepage social image.
// Run against the docs dev server; this does not build the application.
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'
import sharp from 'sharp'

const output = new URL('../src/assets/og/', import.meta.url)
const browser = await chromium.launch({ channel: process.env.LUMEN_OG_PREVIEW_CHANNEL || undefined })

try {
  const context = await browser.newContext({
    colorScheme: 'light',
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
    viewport: { width: 1100, height: 1400 }
  })
  await context.addInitScript(() => localStorage.setItem('lumen-theme', 'lumen-light'))
  const page = await context.newPage()
  const response = await page.goto(process.env.LUMEN_OG_PREVIEW_URL ?? 'http://localhost:4321/', {
    waitUntil: 'load'
  })
  if (response?.status() !== 200) throw new Error(`Docs preview returned HTTP ${response?.status()}`)
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
  await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' })
  await page.evaluate(() => document.fonts.ready)
  const theme = await page.locator('html').getAttribute('data-theme')
  if (theme !== 'lumen-light') throw new Error(`Expected Lumen light, received ${theme}`)
  const workbench = page.locator('.home-workbench')
  await workbench.scrollIntoViewIfNeeded()
  const screenshot = await workbench.screenshot({ animations: 'disabled' })
  await mkdir(output, { recursive: true })
  await sharp(screenshot)
    .webp({ quality: 92 })
    .toFile(fileURLToPath(new URL('home-desktop.webp', output)))
  process.stdout.write('Captured the complete homepage workbench at 2× resolution.\n')
} finally {
  await browser.close()
}
