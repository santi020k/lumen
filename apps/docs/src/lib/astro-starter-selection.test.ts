import { expect, test } from 'vitest'

import {
  isFeedEnabled,
  resolveSiteConfig,
  templateIds,
  templatePaths
} from '../../../../examples/astro-starter/src/lib/site-config'

import { selectedRoutes } from '../../../../examples/astro-starter/src/lib/starter-routes'

test('every nonempty template selection has a home and only exposes its own routes', () => {
  const selections: string[][] = [[]]
  for (const id of templateIds) selections.push(...selections.map(set => [...set, id]))

  for (const templates of selections.slice(1)) {
    const config = resolveSiteConfig({ templates })
    expect(config.home).toBe(templates[0])
    const routes = selectedRoutes(config).map(route => route.pattern)
    for (const id of templateIds.filter(template => template !== 'landing')) {
      expect(routes.includes(`/${templatePaths[id]}`)).toBe(templates.includes(id))
    }
    for (const route of ['/blog/[slug]', '/rss.xml']) {
      expect(routes.includes(route)).toBe(templates.includes('blog'))
    }
  }
})

test('a blog can turn off its feed without removing posts', () => {
  const config = resolveSiteConfig({ templates: ['portfolio', 'blog'], home: 'blog', features: { rss: false } })
  expect(config.home).toBe('blog')
  expect(isFeedEnabled(config)).toBe(false)
  expect(selectedRoutes(config).map(route => route.pattern)).toEqual(['/portfolio', '/blog', '/blog/[slug]'])
})

test('rejects inconsistent selections and unsafe links before rendering', () => {
  for (const config of [
    { templates: [] },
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
