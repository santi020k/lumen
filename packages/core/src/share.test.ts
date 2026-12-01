import { describe, expect, test as it, vi } from 'vitest'

import {
  canLumenShareNatively,
  createLumenShareHref,
  createLumenShareLinks,
  isLumenShareTarget,
  lumenShareTargetLabels,
  lumenShareTargetOpensNewTab,
  lumenShareTargets,
  requestLumenNativeShare,
  resolveLumenShareTargets,
  resolveLumenShareUrl
} from './share.js'

const url = 'https://Lumen.santi020k.com/docs/../guide?a=1&b=caf\u00E9#top'
const normalized = 'https://lumen.santi020k.com/guide?a=1&b=caf%C3%A9#top'

describe('resolveLumenShareUrl', () => {
  it('accepts and normalizes http and https URLs', () => {
    expect(resolveLumenShareUrl(url)).toBe(normalized)
    expect(resolveLumenShareUrl('http://example.com')).toBe('http://example.com/')
  })

  it('rejects executable schemes, credentials, controls, backslashes, and non-strings', () => {
    for (const value of [
      'javascript:alert(1)',
      'data:text/html,x',
      'mailto:a@b.c',
      'ftp://example.com',
      'https://user:pass@example.com',
      'https://example.com /x',
      'https://example.com/\n',
      '\\\\example.com',
      '//example.com',
      '/relative',
      '',
      42,
      null,
      undefined
    ]) {
      expect(resolveLumenShareUrl(value)).toBeUndefined()
    }
  })

  it('resolves relative paths only against an explicit base', () => {
    expect(resolveLumenShareUrl('/post', 'https://example.com/blog/')).toBe('https://example.com/post')
    expect(resolveLumenShareUrl('javascript:alert(1)', 'https://example.com')).toBeUndefined()
  })
})

describe('createLumenShareHref', () => {
  it('builds encoded intents for every target', () => {
    const input = { text: 'Read & share', title: 'Lumen #5', url }
    const encodedUrl = encodeURIComponent(normalized)

    expect(createLumenShareHref('linkedin', input)).toBe(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
    )
    expect(createLumenShareHref('x', input)).toBe(`https://x.com/intent/post?url=${encodedUrl}&text=Read%20%26%20share`)
    expect(createLumenShareHref('whatsapp', input)).toBe(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(`Read & share ${normalized}`)}`
    )
    expect(createLumenShareHref('bluesky', input)).toBe(
      `https://bsky.app/intent/compose?text=${encodeURIComponent(`Read & share ${normalized}`)}`
    )
    expect(createLumenShareHref('reddit', input)).toBe(
      `https://www.reddit.com/submit?url=${encodedUrl}&title=Lumen%20%235`
    )
    expect(createLumenShareHref('email', input)).toBe(
      `mailto:?subject=Lumen%20%235&body=${encodeURIComponent(`Read & share\n\n${normalized}`)}`
    )
  })

  it('omits optional text parameters and falls back to the title as the message', () => {
    const encodedExample = encodeURIComponent('https://example.com/')

    expect(createLumenShareHref('email', { url: 'https://example.com' })).toBe(`mailto:?body=${encodedExample}`)
    expect(createLumenShareHref('x', { title: '  ', url: 'https://example.com' })).toBe(
      `https://x.com/intent/post?url=${encodedExample}`
    )
    expect(createLumenShareHref('whatsapp', { title: 'Hi', url: 'https://example.com' })).toBe(
      `https://api.whatsapp.com/send?text=Hi%20${encodedExample}`
    )
    expect(createLumenShareHref('reddit', { url: 'https://example.com' })).toBe(
      `https://www.reddit.com/submit?url=${encodedExample}`
    )
  })

  it('rejects unsafe URLs', () => {
    expect(createLumenShareHref('linkedin', { url: 'javascript:alert(1)' })).toBeUndefined()
    expect(createLumenShareHref('email', { url: 'https://user@example.com' })).toBeUndefined()
  })

  it('does not throw on lone surrogates and stays linear on adversarial input', () => {
    expect(createLumenShareHref('x', { text: '\uD800 \uDC00 😀', url: 'https://example.com' })).toBe(
      `https://x.com/intent/post?url=${encodeURIComponent('https://example.com/')}&text=${encodeURIComponent('\uFFFD \uFFFD \uD83D\uDE00')}`
    )

    const long = '&'.repeat(200_000)
    const started = performance.now()
    const href = createLumenShareHref('email', {
      text: long,
      title: long,
      url: `https://example.com/${'a'.repeat(50_000)}`
    })

    expect(href?.length).toBeGreaterThan(1_200_000)
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('targets and labels', () => {
  it('exposes a label for every target and new-tab policy', () => {
    for (const target of lumenShareTargets) expect(lumenShareTargetLabels[target]).toMatch(/\S/u)
    expect(lumenShareTargetOpensNewTab('email')).toBe(false)
    expect(lumenShareTargetOpensNewTab('linkedin')).toBe(true)
  })

  it('creates adapter-ready links with localized labels and no links for unsafe URLs', () => {
    expect(
      createLumenShareLinks({ url: 'https://example.com' }, 'email linkedin', { email: 'Send by mail', linkedin: null })
    ).toEqual([
      {
        href: `mailto:?body=${encodeURIComponent('https://example.com/')}`,
        label: 'Send by mail',
        newTab: false,
        target: 'email'
      },
      {
        href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://example.com/')}`,
        label: 'Share on LinkedIn',
        newTab: true,
        target: 'linkedin'
      }
    ])
    expect(createLumenShareLinks({ url: 'javascript:alert(1)' })).toEqual([])
    expect(createLumenShareLinks({ url: 'https://example.com' }).map(link => link.target)).toEqual([
      'linkedin',
      'x',
      'email'
    ])
  })

  it('treats blank or whitespace-only labels as missing so defaults name the action', () => {
    const links = createLumenShareLinks({ url: 'https://example.com' }, 'email linkedin x', {
      email: '',
      linkedin: ' \t\n ',
      x: ' Post on X '
    })

    expect(links.map(link => link.label)).toEqual(['Share by email', 'Share on LinkedIn', ' Post on X '])
  })

  it('normalizes target lists from arrays and attribute strings', () => {
    expect(resolveLumenShareTargets(undefined)).toEqual(['linkedin', 'x', 'email'])
    expect(resolveLumenShareTargets(' Reddit  x x unknown email ')).toEqual(['reddit', 'x', 'email'])
    expect(resolveLumenShareTargets(['bluesky', 3, 'whatsapp', 'bluesky'])).toEqual(['bluesky', 'whatsapp'])
    expect(resolveLumenShareTargets('')).toEqual([])
    expect(isLumenShareTarget('email')).toBe(true)
    expect(isLumenShareTarget('Email')).toBe(false)
  })
})

describe('requestLumenNativeShare', () => {
  it('shares safe data and reports success', async () => {
    const share = vi.fn(() => Promise.resolve())

    expect(canLumenShareNatively({ share })).toBe(true)
    await expect(
      requestLumenNativeShare({ share }, { text: ' ', title: 'Lumen', url: 'https://example.com' })
    ).resolves.toBe('shared')
    expect(share).toHaveBeenCalledWith({ title: 'Lumen', url: 'https://example.com/' })
  })

  it('never throws for cancellation, failures, missing support, canShare rejection, or unsafe URLs', async () => {
    const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' })

    await expect(
      requestLumenNativeShare({ share: () => Promise.reject(abort) }, { url: 'https://example.com' })
    ).resolves.toBe('aborted')
    await expect(
      requestLumenNativeShare({ share: () => Promise.reject(new Error('denied')) }, { url: 'https://example.com' })
    ).resolves.toBe('failed')
    await expect(
      requestLumenNativeShare(
        {
          share: () => {
            throw new TypeError('sync')
          }
        },
        { url: 'https://example.com' }
      )
    ).resolves.toBe('failed')
    await expect(requestLumenNativeShare({}, { url: 'https://example.com' })).resolves.toBe('unsupported')
    await expect(requestLumenNativeShare(undefined, { url: 'https://example.com' })).resolves.toBe('unsupported')
    await expect(
      requestLumenNativeShare({ canShare: () => false, share: vi.fn() }, { url: 'https://example.com' })
    ).resolves.toBe('unsupported')
    await expect(requestLumenNativeShare({ share: vi.fn() }, { url: 'javascript:alert(1)' })).resolves.toBe(
      'unsupported'
    )
    expect(canLumenShareNatively(undefined)).toBe(false)
  })
})
