// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { defineLumenElements } from '../define.js'

import { LumenHeadingAnchorElement, lumenHeadingAnchorElementConfig } from './heading-anchor.js'

const mount = (inner: string, attributes: Readonly<Record<string, string>> = {}): HTMLElement => {
  const element = document.createElement(lumenHeadingAnchorElementConfig.tagName)

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  element.innerHTML = inner

  document.body.append(element)

  return element
}

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

beforeAll(() => {
  defineLumenElements(['CopyButton'])

  if (!customElements.get(lumenHeadingAnchorElementConfig.tagName)) {
    customElements.define(lumenHeadingAnchorElementConfig.tagName, LumenHeadingAnchorElement)
  }
})

afterEach(() => {
  vi.unstubAllGlobals()

  document.body.replaceChildren()

  window.history.replaceState(null, '', '/')
})

describe('lumen-heading-anchor', () => {
  it('adds a fragment link and a revealed copy button after the authored heading', () => {
    const element = mount('<h3 id="get started">Get <code>started</code></h3>')
    const heading = required(element.querySelector('h3'))
    const link = required(
      element.querySelector<HTMLAnchorElement>('.ui-heading-anchor__actions > a.ui-heading-anchor__link')
    )
    const copy = required(element.querySelector<HTMLElement>('.ui-heading-anchor__actions > lumen-copy-button'))

    expect(element.classList.contains('ui-heading-anchor')).toBe(true)
    expect(element.dataset.level).toBe('3')
    expect(heading.classList.contains('ui-heading-anchor__heading')).toBe(true)
    expect(link.getAttribute('href')).toBe('#get%20started')
    expect(link.getAttribute('aria-label')).toBe('Link to section: Get started')
    expect(copy.classList.contains('ui-heading-anchor__copy')).toBe(true)
    expect(copy.hidden).toBe(false)
    expect(copy.getAttribute('label')).toBe('Copy link to section: Get started')
    expect(copy.getAttribute('value')).toBe(`${window.location.origin}/#get%20started`)
    expect(copy.querySelector('[data-slot="copy-copied"] svg')).not.toBeNull()
  })

  it('maps localized labels and updates in place', () => {
    const element = mount('<h2 id="api">Reference</h2>', { 'link-label': 'Enlace a {heading}' })
    const copy = required(element.querySelector('lumen-copy-button'))

    expect(element.querySelector('a')?.getAttribute('aria-label')).toBe('Enlace a Reference')

    element.setAttribute('label', 'API')

    element.setAttribute('copy-label', 'Share link to {heading}')

    expect(element.querySelector('lumen-copy-button')).toBe(copy)
    expect(element.querySelectorAll('.ui-heading-anchor__actions')).toHaveLength(1)
    expect(element.querySelector('a')?.getAttribute('aria-label')).toBe('Enlace a API')
    expect(copy.getAttribute('label')).toBe('Share link to API')
  })

  it('no-copy keeps only the permalink, and a heading without an id gets no controls', () => {
    const plain = mount('<h2 id="faq">FAQ</h2>', { 'no-copy': '' })

    expect(plain.querySelector('a.ui-heading-anchor__link')).not.toBeNull()
    expect(plain.querySelector('lumen-copy-button')).toBeNull()

    const bare = mount('<h2>No id</h2>')

    expect(bare.querySelector('.ui-heading-anchor__actions')).toBeNull()
  })

  it('copies the absolute URL of the current location through CopyButton', async () => {
    const writeText = vi.fn(() => Promise.resolve())

    vi.stubGlobal('navigator', { clipboard: { writeText } })

    const element = mount('<h2 id="install">Install</h2>')

    window.history.replaceState(null, '', '/docs/guide?v=1#old')

    required(element.querySelector<HTMLElement>('lumen-copy-button')).click()

    await Promise.resolve()

    expect(writeText).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/docs/guide?v=1#install`)
  })

  it('hides the copy button again when disconnected', () => {
    const element = mount('<h2 id="install">Install</h2>')
    const copy = required(element.querySelector<HTMLElement>('lumen-copy-button'))

    element.remove()

    expect(copy.hidden).toBe(true)
  })
})
