import { describe, expect, test as it } from 'vitest'

import { resolveLumenSiteFooterLinks } from './site-footer.js'

describe('resolveLumenSiteFooterLinks', () => {
  it('keeps relative and http(s) links with a trimmed label', () => {
    expect(
      resolveLumenSiteFooterLinks([
        { href: '/docs', label: '  Docs  ' },
        { href: 'https://github.com/santi020k/lumen', label: 'GitHub' },
        { href: '#top', label: 'Top' }
      ])
    ).toEqual([
      { href: '/docs', label: 'Docs' },
      { href: 'https://github.com/santi020k/lumen', label: 'GitHub' },
      { href: '#top', label: 'Top' }
    ])
  })

  it('drops unsafe destinations, empty labels, and malformed entries', () => {
    expect(
      resolveLumenSiteFooterLinks([
        { href: 'javascript:alert(1)', label: 'Run' },
        { href: '//evil.example', label: 'Away' },
        { href: 'https://user:pass@example.com', label: 'Secret' },
        { href: '/a', label: '   ' },
        { href: '/b' },
        null,
        'href',
        42,
        { href: '/c', label: 'Kept' }
      ])
    ).toEqual([{ href: '/c', label: 'Kept' }])
  })

  it('returns no links for anything but an array', () => {
    for (const value of [undefined, null, '/docs', { href: '/docs', label: 'Docs' }]) {
      expect(resolveLumenSiteFooterLinks(value)).toEqual([])
    }
  })

  it('stays linear for long input', () => {
    const links = Array.from({ length: 10_000 }, (_, index) => ({
      href: `/${index}`,
      label: `${'a'.repeat(64)}${index}`
    }))

    expect(resolveLumenSiteFooterLinks(links)).toHaveLength(10_000)
    expect(resolveLumenSiteFooterLinks([{ href: `/${'a'.repeat(5000)}`, label: 'Long' }])).toEqual([])
  })
})
