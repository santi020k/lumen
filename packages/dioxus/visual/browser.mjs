import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { chromium } from '@playwright/test'

const [output, width, height] = process.argv.slice(2)
const targets = JSON.parse(await readFile(new URL('./targets.json', import.meta.url), 'utf8'))
const font = await readFile(new URL('../../../fonts/inter/Inter.ttf', import.meta.url), 'base64')
const browser = await chromium.launch({ args: ['--force-color-profile=srgb'] })

try {
  const page = await browser.newPage({
    colorScheme: 'light',
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    viewport: { width: Number(width), height: Number(height) }
  })

  await page.route('**/*', route => route.abort())
  await page.setContent(await readFile(join(output, 'gallery.html'), 'utf8'))
  await page.addStyleTag({
    content: `@font-face { font-family: Inter; font-weight: 100 900; src: url(data:font/ttf;base64,${font}) format("truetype"); }`
  })
  await page.evaluate(async () => {
    const faces = await document.fonts.load('16px Inter')
    if (!faces.length) throw new Error('Inter did not load in Chromium')
    await document.fonts.ready
  })

  for (const [name, selector] of Object.entries(targets)) {
    await page
      .locator(selector)
      .first()
      .screenshot({
        animations: 'disabled',
        caret: 'hide',
        path: join(output, `${name}-chromium.png`),
        scale: 'css',
        timeout: 10000
      })
  }
} finally {
  await browser.close()
}
