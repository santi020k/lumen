import { socialImageSize } from './social'

export const siteName = 'Lumen Dots'
export const siteLocale = 'en_US'
export const defaultSiteUrl = 'https://dots.santi020k.com/'

/** Search engines show about 160 characters of a description. */
export const maxDescriptionLength = 160

const sentenceEnd = (text: string, index: number): boolean =>
  (text[index] === '.' || text[index] === '!' || text[index] === '?') &&
  (index === text.length - 1 || text[index + 1] === ' ')

/**
 * Shorten a description to whole sentences that fit, or to whole words with an ellipsis when the first
 * sentence alone is too long. One linear pass, so long input stays cheap.
 */
export const metaDescription = (text: string, limit = maxDescriptionLength): string => {
  const clean = text.trim().split(/\s+/u).join(' ')

  if (clean.length <= limit) return clean

  let lastSentence = -1
  let lastSpace = -1

  for (let index = 0; index < limit; index++) {
    if (sentenceEnd(clean, index)) lastSentence = index
    if (clean[index] === ' ' && index < limit - 1) lastSpace = index
  }

  if (lastSentence > 0) return clean.slice(0, lastSentence + 1)

  const cut = lastSpace > 0 ? clean.slice(0, lastSpace) : clean.slice(0, limit - 1)

  return `${cut.replace(/[,;:]$/u, '')}…`
}

/** Pages that exist only to move visitors or to be framed elsewhere stay out of search. */
const noindexPaths = new Set(['/404', '/dots', '/dots/embed', '/recipes', '/studio/embed'])

export const isIndexablePath = (pathname: string): boolean => {
  if (pathname === '/404.html') return false
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname

  return !noindexPaths.has(path) && path !== '/components' && !path.startsWith('/components/')
}

export interface Breadcrumb {
  href: string
  label: string
}

interface StructuredDataInput {
  breadcrumbs?: Breadcrumb[] | undefined
  description: string
  image: string
  pathname: string
  site: string | URL
  title: string
}

/** The JSON-LD graph for one page: the site, its publisher, the page and its trail. */
export const structuredData = ({
  breadcrumbs = [],
  description,
  image,
  pathname,
  site,
  title
}: StructuredDataInput) => {
  const at = (path: string) => new URL(path, site).href
  const organizationId = at('/#organization')
  const websiteId = at('/#website')
  const docs = pathname === '/docs' || pathname.startsWith('/docs/')

  const graph: Record<string, unknown>[] = [
    {
      '@id': organizationId,
      '@type': 'Organization',
      name: 'Lumen UI',
      sameAs: ['https://github.com/santi020k/lumen', 'https://lumen.santi020k.com'],
      url: 'https://lumen.santi020k.com'
    },
    {
      '@id': websiteId,
      '@type': 'WebSite',
      inLanguage: 'en',
      name: siteName,
      publisher: { '@id': organizationId },
      url: at('/')
    },
    {
      '@id': at(`${pathname}#webpage`),
      '@type': docs ? 'TechArticle' : 'WebPage',
      description,
      ...(docs ? { headline: title } : {}),
      inLanguage: 'en',
      isAccessibleForFree: true,
      isPartOf: { '@id': websiteId },
      name: title,
      primaryImageOfPage: { '@type': 'ImageObject', contentUrl: image, ...socialImageSize },
      publisher: { '@id': organizationId },
      url: at(pathname)
    }
  ]

  if (breadcrumbs.length > 0) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        item: at(item.href),
        name: item.label,
        position: index + 1
      }))
    })
  }

  return { '@context': 'https://schema.org', '@graph': graph }
}

/** JSON that is safe inside a script element: no tag can close it and no line separator can break it. */
export const serializeJsonLd = (value: unknown): string =>
  JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll(' ', '\\u2028')
    .replaceAll(' ', '\\u2029')
