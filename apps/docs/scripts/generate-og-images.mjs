import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { createCards, defineConfig, pathnameOutput } from '@santi020k/og'
import { auditSite } from '@santi020k/og/audit'

import nativeCaptureManifest from '../src/data/native-component-captures.json' with { type: 'json' }
import { getSocialCardMetadata } from '../src/lib/social-cards.ts'
import { getSocialImageSize } from '../src/lib/social-image.ts'

import { decodeMetadataText } from './seo-rules.mjs'
import { socialCardRenderer, socialCardSources } from './social-card-renderer.mjs'

const directory = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(directory, '..')
const repositoryRoot = path.resolve(root, '../..')
const buildDirectory = process.env.LUMEN_DOCS_OUT_DIR ?? 'dist'

// Discover routes from final HTML. Image checks run again after generation after the build.
const { pages: builtPages } = await auditSite({
  directory: buildDirectory,
  exclude: ['internal/**'],
  root
})

// Blog posts reuse the Figma cover already shown in the article, so a share card matches the page.
const getBlogCoverSource = pathname => {
  const slug = /^\/blog\/([a-z0-9-]+)$/u.exec(pathname)?.[1]

  if (!slug) return

  const source = `src/assets/blog/${slug}.png`

  return existsSync(path.join(root, source)) ? source : undefined
}

export const createSocialCardData = item => {
  const metadata = getSocialCardMetadata({
    ...item,
    description: decodeMetadataText(item.description ?? ''),
    title: decodeMetadataText(item.title ?? '')
  })

  const capture = nativeCaptureManifest.captures.find(
    entry => metadata.pathname === `/docs/${entry.platform}/components/${entry.slug}`
  )
  const blogCover = getBlogCoverSource(metadata.pathname)

  return { ...metadata, image: capture ? `public${capture.src}` : blogCover }
}

const pages = builtPages.filter(item => item.indexable && !item.redirect).map(createSocialCardData)

if (pages.length === 0) throw new Error('Build the documentation before generating social images.')

export default defineConfig({
  cards: createCards(pages, item => item, {
    output: item => pathnameOutput(item.pathname),
    sources: item =>
      ['scripts/generate-og-images.mjs', ...socialCardSources, ...(item.image ? [item.image] : [])].map(source =>
        path.relative(repositoryRoot, path.resolve(root, source))
      ),
    route: item => ({
      alt: item.alt,
      description: item.description,
      pathname: item.pathname,
      title: item.title
    })
  }).map(card => ({ ...card, ...getSocialImageSize(card.data.pathname) })),
  cache: { manifest: 'apps/docs/.og-cache.json' },
  clean: true,
  concurrency: 4,
  outputDirectory: 'apps/docs/public/og/pages',
  routeManifest: { cacheBust: true, file: 'apps/docs/public/og/manifest.json', publicPath: '/og/pages' },
  renderer: socialCardRenderer,
  root: repositoryRoot
})
