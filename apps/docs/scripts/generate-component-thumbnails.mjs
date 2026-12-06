// Captures the live preview of every web component docs page as a small light and dark thumbnail
// for the component catalog cards.
//
// Usage: start the docs site (`pnpm run dev` or `astro preview`), then run
//   LUMEN_THUMBNAIL_URL=http://127.0.0.1:4321 node apps/docs/scripts/generate-component-thumbnails.mjs [slug ...]
// Pass slugs to refresh only those components. Set LUMEN_THUMBNAIL_CHANNEL=chrome to capture with an
// installed Chrome instead of Playwright's downloaded Chromium.
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { chromium } from '@playwright/test'
import sharp from 'sharp'

import { componentDocs } from '../src/data/docs.ts'
import { toSlug } from '../src/lib/routes.ts'

const output = path.resolve(import.meta.dirname, '../public/component-previews')
const manifest = path.resolve(import.meta.dirname, '../src/data/component-thumbnails.json')
const base = process.env.LUMEN_THUMBNAIL_URL ?? 'http://127.0.0.1:4321'
const only = new Set(process.argv.slice(2))
const slugs = componentDocs.map(component => toSlug(component.name)).filter(slug => only.size === 0 || only.has(slug))
const width = 480
const height = 270
const concurrency = Number(process.env.LUMEN_THUMBNAIL_CONCURRENCY ?? 2)

await mkdir(output, { recursive: true })

const browser = await chromium.launch({ channel: process.env.LUMEN_THUMBNAIL_CHANNEL || undefined })
const failures = []

const captureMode = async mode => {
  const context = await browser.newContext({
    colorScheme: mode,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    viewport: { width: 1100, height: 900 }
  })

  await context.addInitScript(theme => localStorage.setItem('lumen-theme', theme), `lumen-${mode}`)

  const queue = [...slugs]

  const worker = async () => {
    while (queue.length > 0) {
      const slug = queue.shift()
      // A fresh page per capture keeps one heavy demo from taking the rest of the queue down.
      const page = await context.newPage()

      page.setDefaultTimeout(60_000)

      try {
        const response = await page.goto(new URL(`/docs/components/${slug}`, base).href, { waitUntil: 'load' })

        if (response?.status() !== 200) throw new Error(`HTTP ${response?.status()}`)

        // The Lumen runtime imports interactive features after `load`; until they bind, tabs and
        // similar demos show their no-script fallback. Idle network means those chunks have run.
        await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
        await page.evaluate(() => document.fonts.ready)

        // The Astro dev toolbar floats over previews when capturing from `astro dev`.
        await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' })

        const preview = page.locator('.component-doc-preview').first()

        await preview.waitFor({ state: 'visible' })

        // Sticky and fixed docs chrome (site header, "On this page" bar) covers the top of tall previews
        // once they scroll into view. Hiding it without removing it keeps the preview position unchanged.
        await preview.evaluate(target => {
          for (const element of document.body.querySelectorAll('*')) {
            if (target.contains(element) || element.contains(target)) continue

            const { position } = getComputedStyle(element)

            if (position === 'sticky' || position === 'fixed')
              element.style.setProperty('visibility', 'hidden', 'important')
          }
        })

        await page.waitForTimeout(250)

        const box = await preview.boundingBox()

        if (!box) throw new Error('No preview box')

        // Keep the top of the example: previews start top-left, and tall ones scroll.
        const clip = {
          x: box.x,
          y: box.y,
          width: box.width,
          height: Math.min(box.height, box.width * (height / width))
        }

        await preview.scrollIntoViewIfNeeded()

        const png = await page.screenshot({ clip: { ...clip, y: (await preview.boundingBox())?.y ?? clip.y } })

        const webp = await sharp(png)
          .resize(width, height, { fit: 'cover', position: 'left top' })
          .webp({ quality: 74, effort: 6 })
          .toBuffer()

        await writeFile(path.join(output, `${slug}-${mode}.webp`), webp)
      } catch (error) {
        failures.push(`${slug} (${mode}): ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`)
      } finally {
        await page.close().catch(() => undefined)
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker))

  await context.close()
}

try {
  for (const mode of ['light', 'dark']) await captureMode(mode)
} finally {
  await browser.close()
}

// The catalog only renders thumbnails that exist in both themes.
const files = new Set(await readdir(output))

const captured = componentDocs
  .map(component => toSlug(component.name))
  .filter(slug => files.has(`${slug}-light.webp`) && files.has(`${slug}-dark.webp`))

await writeFile(manifest, `${JSON.stringify(captured, null, 2)}\n`)

if (failures.length > 0) {
  process.stderr.write(`Thumbnail capture failed for:\n${failures.join('\n')}\n`)

  process.exitCode = 1
} else {
  process.stdout.write(`Captured ${slugs.length * 2} component thumbnails in ${path.relative(process.cwd(), output)}\n`)
}
