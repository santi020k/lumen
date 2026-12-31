import { expect, test } from 'vitest'

import {
  defaultSiteConfig,
  detailPath,
  isFeedEnabled,
  resolveSiteConfig,
  starterBrandingLeft,
  templateIds,
  templatePath
} from '../../../../examples/astro-starter/src/lib/site-config'

import { footerCopy, pageMetadata } from '../../../../examples/astro-starter/src/lib/site-metadata'
import { selectedRoutes } from '../../../../examples/astro-starter/src/lib/starter-routes'

test('every nonempty template selection has a home and only exposes its own routes', () => {
  const selections: string[][] = [[]]
  for (const id of templateIds) selections.push(...selections.map(set => [...set, id]))

  for (const templates of selections.slice(1)) {
    const config = resolveSiteConfig({ templates })
    expect(config.home).toBe(templates[0])
    const routes = selectedRoutes(config).map(route => route.pattern)
    expect(routes.filter(path => path === '/')).toHaveLength(1)
    for (const id of templateIds.filter(template => templatePath(config, template) !== '')) {
      const path = templatePath(config, id)
      expect(routes.includes(`/${path}`)).toBe(templates.includes(id))
    }
    for (const section of ['blog', 'portfolio', 'ecommerce'] as const) {
      expect(routes.includes(`/${detailPath(config, section)}/[slug]`)).toBe(templates.includes(section))
    }
    expect(routes.includes('/rss.xml')).toBe(templates.includes('blog'))
  }
})

test('a blog can turn off its feed without removing posts', () => {
  const config = resolveSiteConfig({ templates: ['portfolio', 'blog'], home: 'blog', features: { rss: false } })
  expect(config.home).toBe('blog')
  expect(selectedRoutes(config)).toContainEqual({ pattern: '/', file: 'home.astro', kind: 'redirect', to: '/blog' })
  expect(isFeedEnabled(config)).toBe(false)
  expect(selectedRoutes(config).map(route => route.pattern)).toEqual([
    '/portfolio',
    '/portfolio/[slug]',
    '/blog',
    '/blog/[slug]',
    '/'
  ])
})

test('rejects inconsistent selections and unsafe links before rendering', () => {
  for (const config of [
    { templates: [] },
    { branding: 'unknown' },
    { pages: { blog: { image: 'javascript:alert(1)' } } },
    { brand: { favicon: '//remote.test/icon.png' } },
    { brand: { touchIcon: '/%2e%2e/icon.png' } },
    { footer: { credit: 'false' } },
    { url: 'data:text/plain,hello' },
    { appearance: { theme: 'unknown' } },
    { brand: { logo: '//outside.test' } },
    { templates: ['portfolio', 'portfolio'] },
    { templates: ['unknown'] },
    { templates: ['blog'], home: 'dashboard' },
    { social: [{ label: 'Profile', href: 'javascript:alert(1)' }] },
    { navigation: { footerLinks: [{ label: 'Profile', href: '//example.org' }] } }
  ]) {
    expect(() => resolveSiteConfig(config)).toThrow('site.config.json')
  }
})

test('production branding keeps explicit page and footer overrides and drops the starter pitch', () => {
  const config = resolveSiteConfig({
    branding: 'production',
    brand: { name: 'Acacia', description: 'Studio in Bogotá', socialImage: '/studio.png' },
    pages: { blog: { title: 'Notes', description: 'Articles', image: '/notes.png' } },
    navigation: { labels: { portfolio: 'Selected work' } },
    footer: { tagline: 'Meet Acacia', text: false, colophon: false, credit: false }
  })
  expect(config.features.starterPromo).toBe(false)
  expect(pageMetadata(config, 'blog')).toMatchObject({ title: 'Notes', description: 'Articles', image: '/notes.png' })
  expect(pageMetadata(config, 'portfolio')).toMatchObject({
    title: 'Selected work',
    description: 'Studio in Bogotá',
    image: '/studio.png'
  })
  expect(footerCopy(config)).toEqual({ tagline: 'Meet Acacia', text: undefined, colophon: undefined, credit: false })
  const demo = resolveSiteConfig({})
  expect(demo.features.starterPromo).toBe(true)
  expect(pageMetadata(demo, 'portfolio').title).toBe('Free Astro Portfolio Template')
})

test('branding cleanup preserves custom link fields and a custom credit', () => {
  const links = defaultSiteConfig.navigation.footerLinks.map(link => ({ ...link, analytics: true }))
  const config = resolveSiteConfig({
    branding: 'production',
    navigation: { footerLinks: links, footerTitle: 'Resources' },
    brand: { credit: 'Acacia Studio' },
    footer: { colophon: 'Our studio' }
  })
  expect(starterBrandingLeft(config, links)).toEqual([])
})
