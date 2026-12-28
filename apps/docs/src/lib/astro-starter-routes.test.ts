import { describe, expect, test as it } from 'vitest'

import { getNextProject, sortProjects } from '../../../../examples/astro-starter/src/lib/project-order'
import { resolveSiteConfig } from '../../../../examples/astro-starter/src/lib/site-config'
import { selectedRoutes } from '../../../../examples/astro-starter/src/lib/starter-routes'
import { configuredHref, starterDetailHref, starterHref } from '../../../../examples/astro-starter/src/site'

describe('Astro starter routes', () => {
  const patterns = (templates: string[]) => selectedRoutes(resolveSiteConfig({ templates })).map(route => route.pattern)

  it('serves the selected template at the root and preserves detail pages', () => {
    expect(patterns(['portfolio'])).toEqual(['/', '/work/[slug]'])
    expect(patterns(['blog'])).toEqual(['/', '/posts/[slug]', '/rss.xml'])
    expect(patterns(['ecommerce'])).toEqual(['/', '/products/[slug]'])
    expect(patterns(['dashboard'])).toEqual(['/'])
    expect(patterns(['landing'])).toEqual(['/'])
  })

  it('keeps named routes and drops blog links and the feed when the blog is removed', () => {
    expect(patterns(['landing', 'portfolio'])).toEqual(['/', '/portfolio', '/portfolio/[slug]'])
    expect(patterns(['ecommerce', 'portfolio'])).toEqual([
      '/ecommerce',
      '/ecommerce/[slug]',
      '/portfolio',
      '/portfolio/[slug]',
      '/'
    ])
  })

  it('prefixes configured local links once and preserves external URLs and anchors', () => {
    expect(configuredHref('/studio/', '/')).toBe('/studio/')
    expect(configuredHref('/studio', '/about/?a=1#team')).toBe('/studio/about/?a=1#team')
    expect(configuredHref('/studio/', '/studio-news')).toBe('/studio/studio-news')
    expect(configuredHref('/', '/about/')).toBe('/about/')
    for (const href of [
      '/studio/about/',
      '/studio?lang=es',
      '/studio#team',
      '#team',
      'mailto:hi@acacia.studio',
      'https://acacia.studio/'
    ]) {
      expect(configuredHref('/studio/', href)).toBe(href)
    }
  })

  it('joins base paths without doubled or trailing slashes and encodes slugs', () => {
    expect(starterHref('/starters/astro/', '/blog/')).toBe('/starters/astro/blog')
    expect(starterHref('', '')).toBe('/')
    expect(starterHref('/', 'rss.xml')).toBe('/rss.xml')
    expect(starterDetailHref('/base', 'ecommerce', 'a b/c')).toBe('/base/ecommerce/a%20b%2Fc')
  })
})

describe('Astro starter case study order', () => {
  const project = (id: string, order: number, year: string) => ({ id, data: { order, year } })

  it('sorts by order, then newest year, then id', () => {
    const sorted = sortProjects([
      project('b', 2, '2025'),
      project('c', 1, '2024'),
      project('a', 1, '2026'),
      project('d', 1, '2026')
    ])

    expect(sorted.map(item => item.id)).toEqual(['a', 'd', 'c', 'b'])
  })

  it('wraps to the first case study and skips a lone one', () => {
    const list = [{ id: 'one' }, { id: 'two' }, { id: 'three' }]

    expect(getNextProject(list, 'one')?.id).toBe('two')
    expect(getNextProject(list, 'three')?.id).toBe('one')
    expect(getNextProject(list, 'missing')).toBeUndefined()
    expect(getNextProject([{ id: 'one' }], 'one')).toBeUndefined()
  })
})
