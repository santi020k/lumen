import { describe, expect, test } from 'vitest'

import { lumenPageNavDefaults, resolveLumenPageNavLabels, resolveLumenPageNavLink } from './page-nav.js'

describe('resolveLumenPageNavLink', () => {
  test('keeps relative and http(s) destinations with a trimmed title', () => {
    expect(resolveLumenPageNavLink({ href: '/docs/install/', title: '  Install  ' })).toEqual({ href: '/docs/install/', title: 'Install' })
    expect(resolveLumenPageNavLink({ href: '?page=2', title: 'Part 2' })).toEqual({ href: '?page=2', title: 'Part 2' })
    expect(resolveLumenPageNavLink({ href: 'https://example.com/a', title: 'A' })).toEqual({ href: 'https://example.com/a', title: 'A' })
  })

  test('drops unsafe or malformed destinations', () => {
    for (const href of ['javascript:alert(1)', 'data:text/html,x', '//evil.example', 'https://user:pass@example.com', '', 42, undefined]) {
      expect(resolveLumenPageNavLink({ href, title: 'Title' })).toBeUndefined()
    }
  })

  test('requires a nonempty title', () => {
    for (const title of ['', '   ', undefined, 3]) {
      expect(resolveLumenPageNavLink({ href: '/a', title })).toBeUndefined()
    }
  })

  test('ignores non-object input', () => {
    for (const value of [undefined, null, 'href', 1]) expect(resolveLumenPageNavLink(value)).toBeUndefined()
  })

  test('rejects very long destinations without scanning them repeatedly', () => {
    expect(resolveLumenPageNavLink({ href: `/${'a'.repeat(100_000)}`, title: 'Long' })).toBeUndefined()
  })
})

describe('resolveLumenPageNavLabels', () => {
  test('defaults to English copy', () => {
    expect(resolveLumenPageNavLabels(undefined)).toEqual(lumenPageNavDefaults)
  })

  test('accepts localized overrides and ignores blank ones', () => {
    expect(resolveLumenPageNavLabels({ label: 'Chapters', next: 'Siguiente', previous: '  ' })).toEqual({
      label: 'Chapters',
      next: 'Siguiente',
      previous: 'Previous'
    })
  })
})
