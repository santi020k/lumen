import { describe, expect, test as it } from 'vitest'

import {
  createLumenPaginationModel,
  getLumenPaginationItems,
  type LumenPaginationItem,
  resolveLumenPaginationHref,
  resolveLumenPaginationLabels,
  resolveLumenPaginationTemplateHref
} from './pagination.js'

const compact = (items: LumenPaginationItem[]): (number | '…')[] =>
  items.map(item => (item.type === 'page' ? item.page : '…'))

describe('getLumenPaginationItems', () => {
  it('pins boundaries and a sibling window with ellipses', () => {
    expect(compact(getLumenPaginationItems({ current: 10, total: 20 }))).toEqual([1, '…', 9, 10, 11, '…', 20])
  })

  it('marks only the current page and keys each ellipsis by side', () => {
    const items = getLumenPaginationItems({ current: 10, total: 20 })

    expect(items.filter(item => item.type === 'page' && item.current)).toEqual([
      { current: true, page: 10, type: 'page' }
    ])
    expect(items.filter(item => item.type === 'ellipsis')).toEqual([
      { key: 'ellipsis-start', type: 'ellipsis' },
      { key: 'ellipsis-end', type: 'ellipsis' }
    ])
  })

  it('shows a single hidden page instead of an ellipsis', () => {
    expect(compact(getLumenPaginationItems({ current: 4, total: 10 }))).toEqual([1, 2, 3, 4, 5, '…', 10])
    expect(compact(getLumenPaginationItems({ current: 7, total: 10 }))).toEqual([1, '…', 6, 7, 8, 9, 10])
  })

  it('lists every page when nothing would be hidden', () => {
    expect(compact(getLumenPaginationItems({ current: 3, total: 5 }))).toEqual([1, 2, 3, 4, 5])
    expect(compact(getLumenPaginationItems({ current: 1, total: 1 }))).toEqual([1])
  })

  it('handles the first and last pages', () => {
    expect(compact(getLumenPaginationItems({ current: 1, total: 10 }))).toEqual([1, 2, '…', 10])
    expect(compact(getLumenPaginationItems({ current: 10, total: 10 }))).toEqual([1, '…', 9, 10])
  })

  it('respects sibling and boundary counts, including zero', () => {
    expect(compact(getLumenPaginationItems({ boundaries: 2, current: 10, siblings: 2, total: 20 }))).toEqual([
      1,
      2,
      '…',
      8,
      9,
      10,
      11,
      12,
      '…',
      19,
      20
    ])
    expect(compact(getLumenPaginationItems({ boundaries: 0, current: 10, siblings: 0, total: 20 }))).toEqual([10])
    expect(compact(getLumenPaginationItems({ boundaries: 3, current: 10, siblings: 1, total: 10 }))).toEqual([
      1,
      2,
      3,
      '…',
      8,
      9,
      10
    ])
  })

  it('clamps and validates untrusted input', () => {
    expect(getLumenPaginationItems({ current: 1, total: 0 })).toEqual([])
    expect(getLumenPaginationItems({ current: 1, total: -4 })).toEqual([])
    expect(getLumenPaginationItems({ current: 1, total: Number.NaN })).toEqual([])
    expect(getLumenPaginationItems({ current: 1, total: Number.POSITIVE_INFINITY })).toEqual([])
    expect(compact(getLumenPaginationItems({ current: 99, total: 5.9 }))).toEqual([1, '…', 4, 5])
    expect(getLumenPaginationItems({ current: 99, total: 5 }).at(-1)).toEqual({ current: true, page: 5, type: 'page' })
    expect(getLumenPaginationItems({ current: -3, total: 5 })[0]).toEqual({ current: true, page: 1, type: 'page' })
    expect(getLumenPaginationItems({ current: Number.NaN, total: 5 })[0]).toEqual({
      current: true,
      page: 1,
      type: 'page'
    })
    expect(compact(getLumenPaginationItems({ current: 10.7, siblings: 1.9, total: 20 }))).toEqual([
      1,
      '…',
      9,
      10,
      11,
      '…',
      20
    ])
    expect(compact(getLumenPaginationItems({ boundaries: Number.NaN, current: 10, siblings: -2, total: 20 }))).toEqual([
      1,
      '…',
      10,
      '…',
      20
    ])
  })

  it('stays proportional to the window for enormous totals', () => {
    const started = performance.now()
    const items = getLumenPaginationItems({ current: 500_000_000, siblings: 1e9, total: 1e9 })

    expect(performance.now() - started).toBeLessThan(50)
    expect(items.length).toBeLessThan(210)
    expect(items.at(-1)).toEqual({ current: false, page: 1e9, type: 'page' })
  })
})

describe('pagination destinations', () => {
  it('accepts relative references and web URLs', () => {
    expect(resolveLumenPaginationHref('?page=2')).toBe('?page=2')
    expect(resolveLumenPaginationHref('/blog/2/')).toBe('/blog/2/')
    expect(resolveLumenPaginationHref('2/')).toBe('2/')
    expect(resolveLumenPaginationHref('#results')).toBe('#results')
    expect(resolveLumenPaginationHref('../archive/page:2')).toBe('../archive/page:2')
    expect(resolveLumenPaginationHref('https://example.com/blog?page=2')).toBe('https://example.com/blog?page=2')
  })

  it.each([
    'javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    'data:text/html,hi',
    '//evil.example/2',
    'https://user:pass@example.com/',
    '/blog\\2',
    ' /blog/2',
    '/blog/\n2',
    '',
    `javascript:${'x'.repeat(100_000)}`,
    42
  ])('rejects %s', value => {
    expect(resolveLumenPaginationHref(value)).toBeUndefined()
  })

  it('expands every {page} placeholder and requires one', () => {
    expect(resolveLumenPaginationTemplateHref('/blog/{page}/?p={page}', 3)).toBe('/blog/3/?p=3')
    expect(resolveLumenPaginationTemplateHref('/blog/', 3)).toBeUndefined()
    expect(resolveLumenPaginationTemplateHref('javascript:go({page})', 3)).toBeUndefined()
    expect(resolveLumenPaginationTemplateHref(undefined, 3)).toBeUndefined()
  })
})

describe('pagination labels and model', () => {
  it('resolves defaults and localized labels', () => {
    const defaults = resolveLumenPaginationLabels()

    expect([defaults.navigation, defaults.previous, defaults.next, defaults.page(4)]).toEqual([
      'Pagination',
      'Previous',
      'Next',
      'Page 4'
    ])

    const localized = resolveLumenPaginationLabels({
      navigation: 'Results navigation',
      next: 'Forward',
      page: 'Go to page {page}',
      previous: ' '
    })

    expect([localized.navigation, localized.previous, localized.next, localized.page(2)]).toEqual([
      'Results navigation',
      'Previous',
      'Forward',
      'Go to page 2'
    ])
    expect(resolveLumenPaginationLabels({ page: page => `p${page}` }).page(7)).toBe('p7')
  })

  it('disables steps at the ends and validates every href', () => {
    const first = createLumenPaginationModel({ current: 1, href: page => `/blog/${page}/`, total: 3 })

    expect(first.previous).toEqual({ href: undefined, label: 'Previous', page: undefined, rel: 'prev' })
    expect(first.next).toEqual({ href: '/blog/2/', label: 'Next', page: 2, rel: 'next' })
    expect(first.items[0]).toEqual({ current: true, href: '/blog/1/', label: 'Page 1', page: 1, type: 'page' })

    const last = createLumenPaginationModel({ current: 3, href: page => `/blog/${page}/`, total: 3 })

    expect(last.next.href).toBeUndefined()
    expect(last.previous.href).toBe('/blog/2/')

    const unsafe = createLumenPaginationModel({ current: 2, href: () => 'javascript:alert(1)', total: 3 })

    expect(unsafe.previous.href).toBeUndefined()
    expect(unsafe.items.every(item => item.type !== 'page' || item.href === undefined)).toBe(true)

    const throwing = createLumenPaginationModel({
      current: 2,
      href: () => {
        throw new Error('boom')
      },
      total: 3
    })

    expect(throwing.next.href).toBeUndefined()
  })

  it('returns an empty model for invalid totals', () => {
    const model = createLumenPaginationModel({ current: 4, href: page => `?page=${page}`, total: 0 })

    expect(model.items).toEqual([])
    expect(model.previous.href).toBeUndefined()
    expect(model.next.href).toBeUndefined()
  })
})

describe('pagination review regressions', () => {
  it('falls back to the default page label when a label function throws or returns blank', () => {
    const model = createLumenPaginationModel({
      current: 2,
      href: page => `/p/${page}`,
      labels: {
        page: page => {
          if (page === 1) throw new Error('label failure')

          return page === 2 ? ' ' : `Label ${page}`
        }
      },
      total: 3
    })

    expect(model.items.map(item => (item.type === 'page' ? item.label : item.key))).toEqual([
      'Page 1',
      'Page 2',
      'Label 3'
    ])
  })

  it('keeps ellipsis keys unique across sibling and boundary windows', () => {
    for (const siblings of [0, 1, 2, 5]) {
      for (const boundaries of [0, 1, 3]) {
        for (const current of [1, 4, 25, 49, 50]) {
          const keys = getLumenPaginationItems({ boundaries, current, siblings, total: 50 }).flatMap(item =>
            item.type === 'ellipsis' ? [item.key] : []
          )

          expect(new Set(keys).size).toBe(keys.length)
        }
      }
    }
  })
})
