import { copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import sharp from 'sharp'

const root = resolve(import.meta.dirname, '..')
const publicRoot = resolve(root, 'public')
const icon = resolve(publicRoot, 'icon.svg')
const pluginAssets = resolve(root, '../../plugins/lumen-ui/assets')

await copyFile(icon, resolve(publicRoot, 'favicon.svg'))

await copyFile(icon, resolve(root, '../../examples/astro-starter/src/assets/lumen-icon.svg'))

for (const [name, size] of [
  ['favicon-16x16.png', 16],
  ['favicon-32x32.png', 32],
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512]
]) {
  await sharp(icon).resize(size, size).png().toFile(resolve(publicRoot, name))
}

await copyFile(resolve(publicRoot, 'favicon-32x32.png'), resolve(pluginAssets, 'icon.png'))

await copyFile(resolve(publicRoot, 'logo.svg'), resolve(pluginAssets, 'logo.svg'))

process.stdout.write('Generated Lumen favicon assets, web app icons, and plugin branding.\n')
