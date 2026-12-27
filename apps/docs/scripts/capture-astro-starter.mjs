// Run with the standalone starter or the hosted /starters/astro route as the base URL.
// Only the five desktop templates in each mode are tracked. Extras stay with the local publishing kit.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { chromium } from '@playwright/test'
import sharp from 'sharp'

import { listingCopy } from './starter-listing.mjs'

const root = path.resolve(import.meta.dirname, '../../..')
const assets = path.join(root, 'docs/assets/astro-starter')
const output = path.join(root, 'dist/artifacts/lumen-astro-starter-v7-publishing')
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4321/starters/astro')
const routes = [
  { name: 'landing', route: '', width: 1280 },
  { name: 'storefront', route: 'ecommerce', width: 1280 },
  { name: 'dashboard', route: 'dashboard', width: 1632 },
  { name: 'portfolio', route: 'portfolio', width: 1264 },
  { name: 'blog', route: 'blog', width: 1744 }
]
const details = [
  { name: 'projects', route: 'portfolio', width: 1536, section: 'selected-work' },
  { name: 'themes', route: '', width: 1376, section: 'themes' },
  { name: 'palette', route: '', width: 1600, section: 'brand' }
]

const selections = ['landing-light', 'storefront-dark', 'dashboard-dark', 'portfolio-dark', 'blog-dark']
const capturePath = (name, mobile) => {
  if (mobile) return `mobile/${name}.jpg`

  const index = selections.indexOf(name)

  if (index < 0) return `alternates/${name}.jpg`

  const folder = index === 4 ? 'optional' : 'upload'

  return `${folder}/0${index + 1}-${name}.jpg`
}

const capture = async (page, shot, mode, mobile, family) => {
  const url = new URL(base)

  if (shot.route) url.pathname = path.posix.join(url.pathname, shot.route)

  // Fit the complete chart and article cards without scaling or hiding individual elements.
  const dotsWidths = { dashboard: 1920, storefront: 1440 }
  const width = family === 'dots' ? (dotsWidths[shot.name] ?? shot.width) : shot.width
  const viewport = mobile ? { width: 390, height: 844 } : { width, height: (width * 9) / 16 }

  await page.setViewportSize(viewport)
  const response = await page.goto(url.href, { waitUntil: 'load' })

  if (!response?.ok()) throw new Error(`Could not load ${url.href} (HTTP ${response?.status()})`)

  const primary = family === (mode === 'dark' ? 'dots' : 'harbor')
  await page
    .locator(`html[data-starter-family="${family}"][data-lumen-scheme="${mode}"] #starter-theme-trigger`)
    .waitFor({
      state: 'attached'
    })
  await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' })
  await page.evaluate(() => document.fonts.ready)

  if (shot.section === 'brand') {
    await page.locator('label[for="starter-palette-gradient-toggle"]').click()
    await page.mouse.move(0, 0)
  }

  if (shot.section) {
    await page.locator(`#${shot.section} .starter-section-header`).evaluate(element => {
      window.scrollBy({ top: element.getBoundingClientRect().top - 94, behavior: 'instant' })
    })
  } else {
    await page.evaluate(() => window.scrollTo(0, 0))
  }

  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)

  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
    throw new Error(`Horizontal overflow on ${shot.name} (${family}, ${mode}, ${viewport.width}px)`)
  }

  const image = await page.screenshot({ animations: 'disabled' })
  const jpeg = await sharp(image)
    .resize({ width: mobile ? 780 : 1600 })
    .jpeg({ quality: 94, chromaSubsampling: '4:4:4', progressive: true })
    .toBuffer()

  const prefix = primary ? '' : `${family}-`
  const filename = capturePath(`${prefix}${shot.name}-${mode}`, mobile)

  await mkdir(path.join(output, path.dirname(filename)), { recursive: true })
  await writeFile(path.join(output, filename), jpeg)

  if (primary && !mobile && !shot.section) {
    const suffix = mode === 'light' ? '' : '-dark'

    await writeFile(path.join(assets, `lumen-astro-starter-${shot.name}${suffix}.jpg`), jpeg)
  }

  process.stdout.write(`${filename}\n`)
}

await mkdir(assets, { recursive: true })
const browser = await chromium.launch()

try {
  for (const [family, mode] of [
    ['harbor', 'light'],
    ['dots', 'dark'],
    ['dots', 'light'],
    ['harbor', 'dark']
  ]) {
    const context = await browser.newContext({
      colorScheme: mode,
      deviceScaleFactor: 2,
      locale: 'en-US',
      reducedMotion: 'reduce'
    })
    if (family === 'dots') await context.addInitScript(() => localStorage.setItem('lumen-starter-family', 'dots'))
    const page = await context.newPage()

    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === base.origin) errors.push(response.url())
    })
    page.setDefaultTimeout(60_000)
    for (const shot of [...routes, ...details]) await capture(page, shot, mode, false, family)
    for (const shot of routes) await capture(page, shot, mode, true, family)
    await context.close()
    if (errors.length) throw new Error(errors.join('\n'))
  }
} finally {
  await browser.close()
}

const copy = listingCopy(await readFile(path.join(root, 'docs/marketing/ASTRO_STARTER.md'), 'utf8'))
const screenshots = selections.slice(0, 4).map(name => capturePath(name, false))
const files = await Promise.all(screenshots.map(file => readFile(path.join(output, file))))
if (files.reduce((sum, file) => sum + file.length, 0) > 8_000_000) throw new Error('Astro carousel exceeds 8 MB')
await writeFile(path.join(output, 'listing.json'), JSON.stringify({ ...copy, screenshots }, null, 2))
