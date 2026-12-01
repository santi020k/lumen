import { describe, expect, test as it, test } from 'vitest'

import { normalizeLumenRouteMotion, resolveLumenRouteMove } from './route-motion.js'

const sections = ['/', '/about/', '/work/', '/projects/', '/travel/', '/blog/']
const spanishSections = sections.map(path => `/es${path}`)
const stripLocale = (pathname: string): string => pathname.replace(/^\/es(?=\/|$)/u, '') || '/'

const move = (from: string, to: string, direction = 'forward', roots = sections) =>
  resolveLumenRouteMove({
    archivePages: true,
    direction,
    from: new URL(from, 'https://example.com'),
    normalizePath: stripLocale,
    sections: roots,
    to: new URL(to, 'https://example.com')
  })

describe('resolveLumenRouteMove', () => {
  it('pans between sections in navigation order and lets the marker glide', () => {
    expect(move('/work/', '/blog/')).toEqual({ glide: true, motion: 'next' })
    expect(move('/blog/', '/about/')).toEqual({ glide: true, motion: 'prev' })
    expect(move('/', '/work/')).toEqual({ glide: true, motion: 'next' })
  })

  it('pans toward a section chosen from inside another section', () => {
    expect(move('/blog/some-post/', '/work/')).toEqual({ glide: true, motion: 'prev' })
    expect(move('/blog/some-post/', '/')).toEqual({ glide: true, motion: 'prev' })
  })

  it('rises into pages opened from a page', () => {
    expect(move('/blog/', '/blog/some-post/')).toEqual({ glide: false, motion: 'deeper' })
    expect(move('/', '/blog/some-post/')).toEqual({ glide: false, motion: 'deeper' })
    expect(move('/work/', '/portfolio/some-project/')).toEqual({ glide: false, motion: 'deeper' })
    expect(move('/blog/tags/astro/', '/blog/some-post/')).toEqual({ glide: false, motion: 'deeper' })
  })

  it('settles back to an enclosing page or a section index', () => {
    expect(move('/blog/some-post/', '/blog/')).toEqual({ glide: false, motion: 'up' })
    expect(move('/portfolio/some-project/', '/work/')).toEqual({ glide: false, motion: 'up' })
    expect(move('/uses/', '/')).toEqual({ glide: false, motion: 'up' })
  })

  it('pans through numbered archive pages without moving the section marker', () => {
    expect(move('/blog/', '/blog/2/')).toEqual({ glide: false, motion: 'next' })
    expect(move('/blog/tags/astro/3/', '/blog/tags/astro/2/')).toEqual({ glide: false, motion: 'prev' })
  })

  it('treats numbered segments as ordinary pages unless archive pages are enabled', () => {
    expect(resolveLumenRouteMove({ from: '/orders/', to: '/orders/1042/' })).toEqual({ glide: false, motion: 'deeper' })
    expect(resolveLumenRouteMove({ from: '/orders/1042/', to: '/orders/1041/' })).toEqual({
      glide: false,
      motion: 'deeper'
    })
    expect(resolveLumenRouteMove({ archivePages: true, from: '/orders/', to: '/orders/2/' })).toEqual({
      glide: false,
      motion: 'next'
    })
  })

  it('replays the forward move in reverse on a history step back', () => {
    expect(move('/blog/some-post/', '/blog/', 'back')).toEqual({ glide: false, motion: 'up' })
    expect(move('/blog/', '/blog/some-post/', 'back')).toEqual({ glide: false, motion: 'deeper' })
    expect(move('/blog/', '/work/', 'back')).toEqual({ glide: true, motion: 'prev' })
    expect(move('/portfolio/some-project/', '/work/', 'back')).toEqual({ glide: false, motion: 'up' })
    expect(move('/blog/3/', '/blog/2/', 'back')).toEqual({ glide: false, motion: 'prev' })
  })

  it('fades in place for the same page under another prefix', () => {
    expect(move('/blog/some-post/', '/es/blog/some-post/')).toEqual({ glide: false, motion: 'fade' })
    expect(move('/es/', '/', 'back')).toEqual({ glide: false, motion: 'fade' })
  })

  it('reads prefixed section roots like canonical ones', () => {
    expect(move('/es/work/', '/es/blog/', 'forward', spanishSections)).toEqual({ glide: true, motion: 'next' })
    expect(move('/es/blog/some-post/', '/es/blog/', 'forward', spanishSections)).toEqual({ glide: false, motion: 'up' })
  })

  it('accepts strings, works without sections, and handles adversarial paths in linear time', () => {
    expect(resolveLumenRouteMove({ from: '/docs', to: '/docs/start' })).toEqual({ glide: false, motion: 'deeper' })
    expect(resolveLumenRouteMove({ from: 'https://example.com/a/', to: 'https://example.com/a/' })).toEqual({
      glide: false,
      motion: 'fade'
    })

    const long = `/${'9/'.repeat(20_000)}x/`

    expect(resolveLumenRouteMove({ from: long, to: `${long}child/` }).motion).toBe('deeper')
  })
})

test('normalizeLumenRouteMotion keeps known motions only', () => {
  expect(normalizeLumenRouteMotion('deeper')).toBe('deeper')
  expect(normalizeLumenRouteMotion('sideways')).toBeUndefined()
})
