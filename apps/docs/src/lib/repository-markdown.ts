import { type SatteriProcessorOptions as MarkdownProcessorOptions, satteri } from '@astrojs/markdown-satteri'
import { scrollableTables } from '@santi020k/site/astro'

const websiteRoutes: Readonly<Record<string, string>> = {
  '/apps/docs/public/examples/themes/harbor.css': '/examples/themes/harbor.css',
  '/docs/community-web-themes.md': '/docs/web/themes',
  '/docs/lumen-classic.md': '/docs/classic',
  '/docs/migrating-v1-to-v2.md': '/docs/migrations/v1-to-v2',
  '/docs/migrating-v2-to-v3.md': '/docs/migrations/v2-to-v3',
  '/docs/migrating-v3-to-v4.md': '/docs/migrations/v3-to-v4',
  '/docs/migrating-v4-to-v5.md': '/docs/migrations/v4-to-v5',
  '/docs/migrating-v5-to-v6.md': '/docs/migrations/v5-to-v6',
  '/docs/migrating-v6-to-v7.md': '/docs/migrations/v6-to-v7',
  '/docs/releases/v7.0.0.md': '/docs/whats-new/v7',
  '/registry/lumen-7-contract.json': '/registry/lumen-7-contract.json'
}

export const resolveRepositoryLink = (href: string, documentPath = '/docs/'): string => {
  if (href.startsWith('#') || href.startsWith('/') || /^[a-z][a-z\d+.-]*:/iu.test(href)) return href

  const resolved = new URL(href, new URL(documentPath, 'https://repository.invalid/'))
  const route = websiteRoutes[resolved.pathname]

  const destination = route ?? `https://github.com/santi020k/lumen/blob/main${resolved.pathname}`
  return `${destination}${resolved.search}${resolved.hash}`
}

// Only the imported repository documents need repository-relative links adapted for the website.
export const repositoryMarkdownLinks: NonNullable<MarkdownProcessorOptions['mdastPlugins']>[number] = context => {
  const pathname = context.fileURL?.pathname

  const documentPath =
    pathname && Object.keys(websiteRoutes).find(path => path.endsWith('.md') && pathname.endsWith(path))

  if (!documentPath) return false

  return {
    definition(node, ctx) {
      ctx.setField(node, 'url', resolveRepositoryLink(node.url, documentPath))
    },
    link(node, ctx) {
      ctx.setField(node, 'url', resolveRepositoryLink(node.url, documentPath))
    },
    name: 'repository-document-links'
  }
}

// Pages that show these documents under their own hero already have the page's only h1.
const heroDocuments = ['/docs/lumen-classic.md']

// Demote the document title to h2 so the page keeps a single h1.
export const heroDocumentTitles: NonNullable<MarkdownProcessorOptions['mdastPlugins']>[number] = context => {
  const pathname = context.fileURL?.pathname

  if (!pathname || !heroDocuments.some(path => pathname.endsWith(path))) return false

  return {
    heading(node, ctx) {
      if (node.depth === 1) ctx.setField(node, 'depth', 2)
    },
    name: 'hero-document-titles'
  }
}

export const repositoryMarkdown = satteri({
  hastPlugins: [() => scrollableTables()],
  mdastPlugins: [repositoryMarkdownLinks, heroDocumentTitles]
})
