// Usage: BENCH_ROOT=… node replicate-screenshots.mjs <run>…
// Crops each session's verifier screenshots to the first screen and writes small WebP copies to
// ../apps/replicates/screenshots/<library>-<run>-<view>.webp. Uses the docs app's sharp install.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const root = process.env.BENCH_ROOT
const runs = process.argv.slice(2)
if (!root || runs.length === 0) {
  console.error('Usage: BENCH_ROOT=… node replicate-screenshots.mjs <run>…')
  process.exit(1)
}
const sharp = createRequire(new URL('../../../apps/docs/package.json', import.meta.url))('sharp')
const out = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'apps', 'replicates', 'screenshots')
const arms = { lumen: 'lumen-tools', shadcn: 'shadcn-tools', mui: 'mui-tools', antd: 'antd-tools', mantine: 'mantine-tools' }
// view: [session, screenshot, crop width, crop height, output width]
const views = {
  light: ['build', '1440-dashboard-light.png', 1440, 900, 1200],
  dark: ['build', '1440-dashboard-dark.png', 1440, 900, 1200],
  phone: ['build', '390-dashboard-light.png', 390, 844, 390],
  team: ['grow', '1440-team-light.png', 1440, 900, 1200],
  ledger: ['ledger', '1440-invoices-light.png', 1440, 900, 1200]
}
fs.mkdirSync(out, { recursive: true })
for (const [id, arm] of Object.entries(arms)) {
  for (const run of runs) {
    for (const [view, [phase, file, width, height, outWidth]] of Object.entries(views)) {
      const source = path.join(root, run, `verify-${arm}-${phase}`, file)
      const { width: fullWidth = width, height: fullHeight = height } = await sharp(source).metadata()
      await sharp(source)
        .extract({ left: 0, top: 0, width: Math.min(width, fullWidth), height: Math.min(height, fullHeight) })
        .resize({ width: outWidth })
        .webp({ quality: 74 })
        .toFile(path.join(out, `${id}-${run}-${view}.webp`))
    }
  }
}
console.log(`Wrote ${fs.readdirSync(out).length} screenshots to ${out}`)
