import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'

import { defineConfig } from '@santi020k/og'
import { auditSite } from '@santi020k/og/audit'

import { decodeMetadataText } from '../../docs/scripts/decode-metadata-text.mjs'
import { socialAlt, socialImageSize, socialPath } from '../src/lib/social.ts'
import { renderer } from './card.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const { pages } = await auditSite({ root, directory: 'dist' })
const cards = pages
  .filter(page => page.indexable && !page.redirect)
  .map(page => {
    if (!page.canonical || !page.title || !page.description) throw new Error(`Incomplete metadata for ${page.route}`)
    const pathname = new URL(page.canonical).pathname
    const title = decodeMetadataText(page.title)
    const description = decodeMetadataText(page.description)
    const route = { pathname, title, description, alt: socialAlt(title) }
    return { ...socialImageSize, output: basename(socialPath(pathname)), data: route, route }
  })
if (!cards.length) throw new Error('Build Dots before generating social cards.')

export default defineConfig({
  root,
  cards,
  renderer,
  cache: {
    manifest: '.astro/og-cache.json',
    sources: [
      'scripts/card.mjs',
      'scripts/component-art.mjs',
      'scripts/generate-og.mjs',
      'src/assets/afterglow.png',
      'public/mark.svg',
      '../figma-plugin/community/assets/source/fonts/Inter-Bold.ttf',
      '../figma-plugin/community/assets/source/fonts/Inter-Regular.ttf'
    ]
  },
  concurrency: 4,
  icons: { source: 'public/mark.svg', background: '#080809', outputDirectory: 'dist' },
  outputDirectory: 'dist/og/pages',
  routeManifest: { file: 'dist/og/manifest.json', publicPath: '/og/pages' }
})
