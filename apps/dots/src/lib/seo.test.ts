import { expect, test } from 'vitest'
import { dotsCatalog } from './dots-catalog.js'
import { isIndexablePath, maxDescriptionLength, metaDescription, serializeJsonLd, structuredData } from './seo.js'

test('short descriptions stay as written', () => {
  expect(metaDescription('Moves dots between SVG outlines as the page scrolls.')).toBe(
    'Moves dots between SVG outlines as the page scrolls.'
  )
  expect(metaDescription('  Two   spaces\nand a line.  ')).toBe('Two spaces and a line.')
})

test('long descriptions keep whole sentences that fit', () => {
  const first = 'Shows one dot for each item and packs the dots into groups, up to 2,000 items.'
  const text = `${first} A new question sends the same dots to their new groups, and loose dots mark the items that are still open.`

  expect(metaDescription(text)).toBe(first)
})

test('a single long sentence ends on a whole word with an ellipsis', () => {
  const text = `${'word '.repeat(60)}end.`
  const result = metaDescription(text)

  expect(result.length).toBeLessThanOrEqual(maxDescriptionLength)
  expect(result.endsWith('word…')).toBe(true)
  expect(metaDescription('x'.repeat(400))).toHaveLength(maxDescriptionLength)
})

test('every component page description is concise and non-empty', () => {
  for (const entry of dotsCatalog) {
    const description = metaDescription(entry.description)

    expect(description.length).toBeGreaterThan(20)
    expect(description.length).toBeLessThanOrEqual(maxDescriptionLength)
  }
})

test('adversarial-length input stays fast', () => {
  expect(metaDescription('a. '.repeat(200_000))).toHaveLength(158)
  expect(metaDescription(' '.repeat(400_000))).toBe('')
})

test('redirects, embeds and the 404 page stay out of search', () => {
  for (const path of [
    '/404.html',
    '/404',
    '/dots',
    '/dots/embed',
    '/studio/embed',
    '/recipes',
    '/components',
    '/components/dot-field'
  ]) {
    expect(isIndexablePath(path)).toBe(false)
  }

  for (const path of ['/', '/showcase', '/studio', '/explore', '/docs', '/docs/api', '/docs/components/dot-field']) {
    expect(isIndexablePath(path)).toBe(true)
  }
})

test('structured data links the page to the site and lists the trail', () => {
  const data = structuredData({
    breadcrumbs: [
      { href: '/', label: 'Lumen Dots' },
      { href: '/docs', label: 'Docs' },
      { href: '/docs/api', label: 'API reference' }
    ],
    description: 'Look up the API.',
    image: 'https://dots.santi020k.com/og/pages/docs--api.webp',
    pathname: '/docs/api',
    site: 'https://dots.santi020k.com',
    title: 'API reference · Lumen Dots'
  })
  const [, website, page, trail] = data['@graph']

  expect(website).toMatchObject({ '@type': 'WebSite', url: 'https://dots.santi020k.com/' })
  expect(page).toMatchObject({
    '@id': 'https://dots.santi020k.com/docs/api#webpage',
    '@type': 'TechArticle',
    isPartOf: { '@id': 'https://dots.santi020k.com/#website' },
    primaryImageOfPage: { height: 630, width: 1200 },
    url: 'https://dots.santi020k.com/docs/api'
  })
  expect(trail).toMatchObject({ '@type': 'BreadcrumbList' })
  expect(JSON.stringify(trail)).toContain('"position":3')
})

test('serialized JSON-LD cannot close its script element', () => {
  const output = serializeJsonLd({ name: '</script><script>alert(1)</script>& ' })

  expect(output).not.toContain('<')
  expect(output).not.toContain('>')
  expect(output).not.toContain(' ')
  expect(JSON.parse(output)).toEqual({ name: '</script><script>alert(1)</script>& ' })
})
