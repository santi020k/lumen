// Local, attended handoff only. The portal has no documented write API. Never store a login or click Save.
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'

import { chromium } from '@playwright/test'

import { listingCopy } from './starter-listing.mjs'

const root = path.resolve(import.meta.dirname, '../../..')
const kit = path.resolve(process.argv[2] ?? path.join(root, 'dist/artifacts/lumen-astro-starter-v7-publishing'))
const listing = JSON.parse(await readFile(path.join(kit, 'listing.json'), 'utf8'))
const copy = listingCopy(await readFile(path.join(root, 'docs/marketing/ASTRO_STARTER.md'), 'utf8'))
if (listing.title !== copy.title || listing.short !== copy.short || listing.description !== copy.description) {
  throw new Error('Refresh the kit from the reviewed listing copy first.')
}

const images = []
for (const [index, file] of listing.screenshots.entries()) {
  if (!/^upload\/0[1-4]-[a-z-]+\.jpg$/u.test(file) || !file.startsWith(`upload/0${index + 1}-`)) {
    throw new Error('Unexpected carousel filename')
  }
  const buffer = await readFile(path.join(kit, file))
  if (buffer.readUInt16BE(0) !== 0xffd8) throw new Error('Expected a JPEG screenshot')
  images.push({ name: path.basename(file), mimeType: 'image/jpeg', buffer })
}
if (images.length !== 4 || images.reduce((sum, image) => sum + image.buffer.length, 0) > 8_000_000) {
  throw new Error('Expected four screenshots within the portal size limit')
}

if (!process.stdin.isTTY || process.env.CI) throw new Error('Use an interactive local terminal')
execFileSync(process.execPath, [path.join(root, '.agents/guard-live.mjs'), 'astro-listing'], { stdio: 'inherit' })
const browser = await chromium.launch({ headless: false })
const terminal = createInterface({ input: process.stdin, output: process.stdout })
const origin = 'https://portal.astro.build'

try {
  const page = await browser.newPage()
  const verifyEditor = async () => {
    if (new URL(page.url()).origin !== origin) throw new Error('Expected the Astro Developer Portal')
    const matches = await page
      .locator('input')
      .evaluateAll(fields => fields.some(field => field.value === 'Lumen Astro Starter'))
    if (!matches) throw new Error('Open the existing Lumen Astro Starter editor')
  }

  await page.goto(origin)
  await terminal.question('Sign in and edit Lumen Astro Starter. Press Enter when the editor is open. ')
  await verifyEditor()
  for (const [label, text] of [
    ['short description', copy.short],
    ['full description', copy.description]
  ]) {
    const field = page.getByRole('textbox', { name: new RegExp(`^${label}`, 'iu') })
    if ((await field.count()) === 1) {
      await field.fill(text)
    } else {
      await terminal.question(`Focus the ${label} field in the editor, then press Enter here. `)
      await verifyEditor()
      const focused = page.locator('textarea:focus, input[type="text"]:focus, [contenteditable="true"]:focus')
      if ((await focused.count()) !== 1 || (await focused.inputValue().catch(() => '')) === copy.title) {
        throw new Error('Expected the selected description field')
      }
      await focused.fill(text)
    }
  }

  await verifyEditor()
  if (
    (await terminal.question('Review the current images. Type upload to attach four replacement screenshots. ')) ===
    'upload'
  ) {
    await verifyEditor()
    const picker = page.locator('input[type="file"][multiple][accept*="image"]')
    if ((await picker.count()) !== 1)
      throw new Error('Expected one multi-image picker. Use the upload folder manually.')
    await picker.setInputFiles(images)
  }
  await terminal.question('Review the changes in the portal. Save or discard them there, then press Enter to close. ')
} finally {
  terminal.close()
  await browser.close()
}
