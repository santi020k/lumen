// @vitest-environment jsdom
import { afterEach, describe, expect, test as it } from 'vitest'

import {
  enhanceLumenHeadingAnchor,
  formatLumenHeadingAnchorLabel,
  lumenHeadingAnchorDefaults,
  lumenHeadingAnchorTextFromHtml,
  normalizeLumenHeadingAnchorLevel,
  resolveLumenHeadingAnchorHref,
  resolveLumenHeadingAnchorUrl
} from './heading-anchor.js'

afterEach(() => {
  document.body.replaceChildren()

  window.history.replaceState(null, '', '/')
})

describe('heading anchor helpers', () => {
  it.each([
    [2, 2],
    [3, 3],
    ['4', 4],
    [6, 6],
    [1, 2],
    [7, 2],
    [2.5, 2],
    ['', 2],
    [null, 2],
    [Number.NaN, 2]
  ])('normalizes level %s to %s', (input, expected) => {
    expect(normalizeLumenHeadingAnchorLevel(input)).toBe(expected)
  })

  it('builds encoded fragments and rejects empty ids', () => {
    expect(resolveLumenHeadingAnchorHref('install')).toBe('#install')
    expect(resolveLumenHeadingAnchorHref(' getting started ')).toBe('#getting%20started')
    expect(resolveLumenHeadingAnchorHref('café#1')).toBe('#caf%C3%A9%231')
    expect(resolveLumenHeadingAnchorHref('   ')).toBeUndefined()
  })

  it('resolves an absolute URL that replaces the current fragment', () => {
    expect(resolveLumenHeadingAnchorUrl('install', 'https://example.com/docs/?tab=a#old')).toBe(
      'https://example.com/docs/?tab=a#install'
    )
    expect(resolveLumenHeadingAnchorUrl('a b', 'https://example.com/')).toBe('https://example.com/#a%20b')
    expect(resolveLumenHeadingAnchorUrl('install', 'not a url')).toBeUndefined()
    expect(resolveLumenHeadingAnchorUrl('', 'https://example.com/')).toBeUndefined()
  })

  it('formats localizable labels and falls back for empty templates', () => {
    expect(formatLumenHeadingAnchorLabel(undefined, ' Install ')).toBe('Link to section: Install')
    expect(formatLumenHeadingAnchorLabel('  ', 'Install', lumenHeadingAnchorDefaults.copyLabel)).toBe(
      'Copy link to section: Install'
    )
    expect(formatLumenHeadingAnchorLabel('Enlace a {heading}', 'Setup')).toBe('Enlace a Setup')
    expect(formatLumenHeadingAnchorLabel('{heading} {unknown}', '$&')).toBe('$& {unknown}')
  })

  it('extracts plain text from rendered heading HTML', () => {
    expect(lumenHeadingAnchorTextFromHtml('Install <code>lumen</code>')).toBe('Install lumen')
    expect(lumenHeadingAnchorTextFromHtml('  Fish &amp; chips\n  <em>&lt;fast&gt;</em> ')).toBe('Fish & chips <fast>')
    expect(lumenHeadingAnchorTextFromHtml('<!-- note -->Q&amp;A &#39;now&#39; &quot;here&quot;&nbsp;x')).toBe(
      'Q&A \'now\' "here" x'
    )
    expect(lumenHeadingAnchorTextFromHtml('1 < 2 & 3')).toBe('1 < 2 & 3')
    expect(lumenHeadingAnchorTextFromHtml('Start <span unterminated')).toBe('Start')
  })

  it('stays linear for adversarial input', () => {
    const inputs = [
      '<'.repeat(100_000),
      '<a'.repeat(100_000),
      '&'.repeat(100_000),
      '&amp'.repeat(50_000),
      `${'<b>'.repeat(50_000)}x`
    ]

    const started = performance.now()

    for (const input of inputs) lumenHeadingAnchorTextFromHtml(input)

    expect(performance.now() - started).toBeLessThan(1000)
    expect(lumenHeadingAnchorTextFromHtml('<'.repeat(10))).toBe('<'.repeat(10))
    expect(lumenHeadingAnchorTextFromHtml(`${'<b>'.repeat(1000)}x`)).toBe('x')
  })
})

const renderAnchor = (id = 'install'): HTMLElement => {
  document.body.innerHTML = `
<div class="ui-heading-anchor" data-slot="heading-anchor" data-ui-heading-anchor>
  <h2 class="ui-heading-anchor__heading" id="${id}">Install</h2>
  <span class="ui-heading-anchor__actions" data-slot="heading-anchor-actions">
    <a class="ui-heading-anchor__link" data-slot="heading-anchor-link" href="#${encodeURIComponent(id)}">#</a>
    <button class="ui-heading-anchor__copy" data-ui-copy-button data-copy-value="#${encodeURIComponent(id)}" hidden type="button">Copy</button>
  </span>
</div>`

  const root = document.querySelector<HTMLElement>('[data-ui-heading-anchor]')

  if (!root) throw new Error('Expected a heading anchor')

  return root
}

const copyButton = (): HTMLButtonElement => {
  const button = document.querySelector<HTMLButtonElement>('.ui-heading-anchor__copy')

  if (!button) throw new Error('Expected a copy button')

  return button
}

describe('enhanceLumenHeadingAnchor', () => {
  it('reveals the copy control with the absolute section URL', () => {
    window.history.replaceState(null, '', '/docs/guide?x=1#top')

    const root = renderAnchor('get started')
    const cleanup = enhanceLumenHeadingAnchor(root)
    const button = copyButton()

    expect(button.hidden).toBe(false)
    expect(button.dataset.copyValue).toBe(`${window.location.origin}/docs/guide?x=1#get%20started`)

    cleanup()

    expect(button.hidden).toBe(true)
  })

  it('refreshes the URL before the copy handler reads it', () => {
    const root = renderAnchor()

    enhanceLumenHeadingAnchor(root)

    const button = copyButton()
    const seen: (string | undefined)[] = []

    button.addEventListener('click', () => {
      seen.push(button.dataset.copyValue)
    })

    window.history.replaceState(null, '', '/moved/')

    button.click()

    expect(seen).toEqual([`${window.location.origin}/moved/#install`])
  })

  it('can write the value attribute that Elements CopyButton reads', () => {
    const root = renderAnchor()

    enhanceLumenHeadingAnchor(root, { valueAttribute: 'value' })

    expect(copyButton().getAttribute('value')).toBe(`${window.location.origin}/#install`)
  })

  it('ignores markup without its own link and copy control', () => {
    document.body.innerHTML = '<div data-ui-heading-anchor><h2 id="x">X</h2></div>'

    const root = document.querySelector<HTMLElement>('[data-ui-heading-anchor]')

    if (!root) throw new Error('Expected a root')

    expect(() => {
      enhanceLumenHeadingAnchor(root)()
    }).not.toThrow()
  })
})
