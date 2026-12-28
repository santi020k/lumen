import { describe, expect, test as it } from 'vitest'

import { getNextProject, sortProjects } from '../../../../examples/astro-starter/src/lib/project-order'
import {
  getStarterPages,
  getStarterRoutes,
  isStarterPageEnabled,
  type StarterConfig,
  starterDetailHref,
  starterFeedHref,
  starterHref,
  starterPageHref
} from '../../../../examples/astro-starter/src/site'

const base = '/starters/astro'
const patterns = (config: StarterConfig) => getStarterRoutes(config).map(route => route.pattern)

describe('Astro starter routes', () => {
  it('builds every template, its detail pages, and the feed by default', () => {
    expect(getStarterRoutes({})).toEqual([
      { pattern: '/', entrypoint: 'landing.astro' },
      { pattern: '/ecommerce', entrypoint: 'ecommerce.astro' },
      { pattern: '/ecommerce/[slug]', entrypoint: 'product.astro' },
      { pattern: '/dashboard', entrypoint: 'dashboard.astro' },
      { pattern: '/portfolio', entrypoint: 'portfolio.astro' },
      { pattern: '/portfolio/[slug]', entrypoint: 'project.astro' },
      { pattern: '/blog', entrypoint: 'blog.astro' },
      { pattern: '/blog/[slug]', entrypoint: 'post.astro' },
      { pattern: '/rss.xml', entrypoint: 'rss.xml.ts' }
    ])
    expect(starterDetailHref(base, 'blog', 'start-with-the-page-you-need', {})).toBe(
      '/starters/astro/blog/start-with-the-page-you-need'
    )
    expect(starterFeedHref(base, {})).toBe('/starters/astro/rss.xml')
  })

  it('serves a single template at the root and builds nothing else', () => {
    const config = { template: 'portfolio' } as const

    expect(getStarterPages(config)).toHaveLength(1)
    expect(patterns(config)).toEqual(['/', '/work/[slug]'])
    expect(starterPageHref(base, 'portfolio', config)).toBe('/starters/astro')
    expect(starterDetailHref(base, 'portfolio', 'form', config)).toBe('/starters/astro/work/form')

    for (const id of ['landing', 'ecommerce', 'dashboard', 'blog'] as const) {
      expect(isStarterPageEnabled(id, config)).toBe(false)
      expect(starterPageHref(base, id, config)).toBeUndefined()
    }

    expect(starterFeedHref(base, config)).toBeUndefined()
  })

  it('keeps the feed with a single blog and moves posts to their own folder', () => {
    const config = { template: 'blog' } as const

    expect(patterns(config)).toEqual(['/', '/posts/[slug]', '/rss.xml'])
    expect(starterDetailHref('', 'blog', 'hello', config)).toBe('/posts/hello')
    expect(starterFeedHref('', config)).toBe('/rss.xml')
  })

  it('puts a single storefront and its products at the root', () => {
    expect(patterns({ template: 'ecommerce' })).toEqual(['/', '/products/[slug]'])
    expect(patterns({ template: 'dashboard' })).toEqual(['/'])
    expect(patterns({ template: 'landing' })).toEqual(['/'])
  })

  it('removes the blog, its posts, and its feed without touching other templates', () => {
    const config = { omit: ['blog'] } as const

    expect(patterns(config)).not.toContain('/rss.xml')
    expect(patterns(config).some(pattern => pattern.startsWith('/blog'))).toBe(false)
    expect(patterns(config)).toContain('/portfolio/[slug]')
    expect(starterFeedHref(base, config)).toBeUndefined()
    expect(starterPageHref(base, 'blog', config)).toBeUndefined()
    expect(starterPageHref(base, 'portfolio', config)).toBe('/starters/astro/portfolio')
  })

  it('moves the first remaining template to the root when the landing page is left out', () => {
    const config = { omit: ['landing'] } as const

    expect(getStarterPages(config)[0]).toMatchObject({ id: 'ecommerce', path: '' })
    expect(patterns(config).slice(0, 2)).toEqual(['/', '/products/[slug]'])
    expect(() => getStarterPages({ omit: ['landing', 'ecommerce', 'dashboard', 'portfolio', 'blog'] })).toThrow(
      /every template/u
    )
  })

  it('a single template wins over omissions', () => {
    expect(patterns({ template: 'blog', omit: ['blog'] })).toEqual(['/', '/posts/[slug]', '/rss.xml'])
  })

  it('joins base paths without doubled or trailing slashes and encodes slugs', () => {
    expect(starterHref('/starters/astro/', '/blog/')).toBe('/starters/astro/blog')
    expect(starterHref('', '')).toBe('/')
    expect(starterHref('/', 'rss.xml')).toBe('/rss.xml')
    expect(starterDetailHref('/base', 'ecommerce', 'a b/c', {})).toBe('/base/ecommerce/a%20b%2Fc')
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
