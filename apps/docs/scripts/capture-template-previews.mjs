// Captures the template gallery previews from the live docs routes in every preview theme and viewport.
//
// Usage: start the docs site (`pnpm run dev` or `astro preview`), then run
//   LUMEN_TEMPLATE_PREVIEW_URL=http://127.0.0.1:4321 node apps/docs/scripts/capture-template-previews.mjs [slug ...]
// Pass slugs to refresh only those templates. Set LUMEN_TEMPLATE_PREVIEW_CHANNEL=chrome to capture with an
// installed Chrome instead of Playwright's downloaded Chromium.
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { chromium } from '@playwright/test'
import sharp from 'sharp'

import { templateSlugs } from '../../../packages/templates/src/templates.ts'

const output = path.resolve(import.meta.dirname, '../../../packages/templates/src/assets/previews')
const base = process.env.LUMEN_TEMPLATE_PREVIEW_URL ?? 'http://127.0.0.1:4321'
const only = new Set(process.argv.slice(2))
const slugs = templateSlugs.filter(slug => only.size === 0 || only.has(slug))
const unknown = [...only].filter(slug => !templateSlugs.includes(slug))

if (unknown.length > 0) throw new Error(`Unknown template slug: ${unknown.join(', ')}`)

// TemplatePreviewFrame.astro expects exactly these families, modes, and viewports.
const families = ['lumen', 'santi020k']
const modes = ['light', 'dark']

const viewports = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 }
}

// The preview chrome and the dev toolbar sit above the template; the gallery shows the template alone.
const hiddenChrome = '.docs-preview-toolbar, astro-dev-toolbar { display: none !important; }'

await mkdir(output, { recursive: true })

const browser = await chromium.launch({ channel: process.env.LUMEN_TEMPLATE_PREVIEW_CHANNEL || undefined })
const failures = []
let captured = 0

try {
  for (const [viewportName, viewport] of Object.entries(viewports)) {
    for (const mode of modes) {
      for (const family of families) {
        const context = await browser.newContext({
          colorScheme: mode,
          deviceScaleFactor: 1,
          reducedMotion: 'reduce',
          viewport
        })

        await context.addInitScript(theme => localStorage.setItem('lumen-theme', theme), `${family}-${mode}`)

        for (const slug of slugs) {
          const page = await context.newPage()

          page.setDefaultTimeout(60_000)

          try {
            const response = await page.goto(new URL(`/templates/${slug}`, base).href, { waitUntil: 'load' })

            if (response?.status() !== 200) throw new Error(`HTTP ${response?.status()}`)

            // Interactive features load after `load`; wait for them so templates show enhanced state.
            await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
            await page.addStyleTag({ content: hiddenChrome })
            await page.evaluate(() => document.fonts.ready)
            await page.evaluate(() => window.scrollTo(0, 0))
            await page.waitForTimeout(300)

            const theme = await page.evaluate(() => document.documentElement.dataset.theme)

            if (theme !== `${family}-${mode}`) throw new Error(`Rendered theme ${theme ?? 'none'}`)

            const png = await page.screenshot()
            const jpeg = await sharp(png).jpeg({ quality: 82, progressive: true }).toBuffer()

            await writeFile(path.join(output, `${slug}-${family}-${mode}-${viewportName}.jpg`), jpeg)

            captured += 1
          } catch (error) {
            const reason = error instanceof Error ? error.message.split('\n')[0] : String(error)

            failures.push(`${slug} ${family}-${mode} ${viewportName}: ${reason}`)
          } finally {
            await page.close().catch(() => undefined)
          }
        }

        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}

if (failures.length > 0) {
  process.stderr.write(`Template preview capture failed for:\n${failures.join('\n')}\n`)

  process.exitCode = 1
} else {
  process.stdout.write(`Captured ${captured} template previews in ${path.relative(process.cwd(), output)}\n`)
}
