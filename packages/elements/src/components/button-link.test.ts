// @vitest-environment jsdom
import { lumenButtonLinkVariants } from '@santi020k/lumen-core'
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { LumenButtonLinkElement as CatalogButtonLinkElement } from '../define.js'
import { defineLumenButtonLink, LumenButtonLinkElement } from './button-link.js'

const mount = (attributes = '', linkAttributes = 'href="/get-started"'): { host: HTMLElement; link: HTMLElement } => {
  document.body.innerHTML = `<lumen-button-link ${attributes}><a ${linkAttributes}>Get started</a></lumen-button-link>`

  const host = document.querySelector<HTMLElement>('lumen-button-link')
  const link = host?.querySelector<HTMLElement>('a')

  if (!host || !link) throw new Error('Expected a button link and its anchor')

  return { host, link }
}

const flushMutations = async (): Promise<void> => {
  await Promise.resolve()
}

beforeAll(() => {
  defineLumenButtonLink()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-button-link', () => {
  it('styles its link as a primary button by default and renders no host box', () => {
    const { host, link } = mount()

    expect(host.className).toBe('ui-button-link')
    expect(host.hasAttribute('data-slot')).toBe(false)
    expect(host.hasAttribute('role')).toBe(false)
    expect(host.hasAttribute('tabindex')).toBe(false)
    expect(link.className).toBe('ui-button-link ui-button ui-button--primary')
    expect(link.getAttribute('data-slot')).toBe('button-link')
    expect(link.getAttribute('href')).toBe('/get-started')
  })

  it.each(lumenButtonLinkVariants.filter(variant => variant !== 'unstyled'))(
    'styles variant="%s" like Astro and React',
    variant => {
      const { link } = mount(`variant="${variant}"`)

      expect(link.className).toBe(`ui-button-link ui-button ui-button--${variant}`)
    }
  )

  it('keeps unstyled links free of button styling', () => {
    const { link } = mount('variant="unstyled"')

    expect(link.className).toBe('ui-button-link ui-button-link--unstyled')
  })

  it.each(['destructive', 'link', 'default', 'Primary', ''])('renders unknown variant %j as primary', value => {
    const { link } = mount(`variant="${value}"`)

    expect(link.className).toBe('ui-button-link ui-button ui-button--primary')
  })

  it('squares icon links, except inline ones', () => {
    expect(mount('shape="icon" variant="ghost"', 'aria-label="Settings" href="/settings"').link.className).toBe(
      'ui-button-link ui-button ui-button--ghost ui-button-link--icon'
    )

    expect(mount('shape="icon" variant="inline"').link.className).toBe('ui-button-link ui-button ui-button--inline')

    expect(mount('shape="round"').link.className).toBe('ui-button-link ui-button ui-button--primary')
  })

  it('follows variant and shape changes without leaving stale classes', () => {
    const { host, link } = mount('variant="secondary"')

    host.setAttribute('variant', 'outline')

    expect(link.className).toBe('ui-button-link ui-button ui-button--outline')

    host.setAttribute('shape', 'icon')

    expect(link.className).toBe('ui-button-link ui-button ui-button--outline ui-button-link--icon')

    host.removeAttribute('shape')
    host.removeAttribute('variant')

    expect(link.className).toBe('ui-button-link ui-button ui-button--primary')
  })

  it('keeps classes and slots the author wrote on the link', () => {
    const { host, link } = mount('variant="ghost"', 'class="hero-cta ui-button" data-slot="hero-action" href="/"')

    expect(link.classList.contains('hero-cta')).toBe(true)
    expect(link.classList.contains('ui-button--ghost')).toBe(true)
    expect(link.getAttribute('data-slot')).toBe('hero-action')

    host.setAttribute('variant', 'unstyled')

    // The author's own `ui-button` stays; only the classes the element added are swapped.
    expect(link.className).toBe('hero-cta ui-button ui-button-link ui-button-link--unstyled')
    expect(link.getAttribute('data-slot')).toBe('hero-action')
  })

  it('decorates a link added after the host connects and releases a removed one', async () => {
    document.body.innerHTML = '<lumen-button-link variant="secondary"></lumen-button-link>'

    const host = document.querySelector<HTMLElement>('lumen-button-link')

    if (!host) throw new Error('Expected a button link')

    const first = document.createElement('a')

    first.href = '/one'

    host.append(first)

    await flushMutations()

    expect(first.className).toBe('ui-button-link ui-button ui-button--secondary')

    const second = document.createElement('a')

    second.href = '/two'

    host.replaceChildren(second)

    await flushMutations()

    expect(first.className).toBe('')
    expect(first.hasAttribute('data-slot')).toBe(false)
    expect(second.className).toBe('ui-button-link ui-button ui-button--secondary')
    expect(second.getAttribute('data-slot')).toBe('button-link')
  })

  it('only decorates a direct link child', () => {
    document.body.innerHTML = '<lumen-button-link><span><a href="/nested">Nested</a></span></lumen-button-link>'

    expect(document.querySelector('a')?.className).toBe('')
  })

  it('stops observing after disconnect', async () => {
    const { host } = mount()

    host.remove()

    const late = document.createElement('a')

    host.append(late)

    await flushMutations()

    expect(late.className).toBe('')
  })

  it('is the ButtonLink element the full catalog registers', () => {
    expect(CatalogButtonLinkElement).toBe(LumenButtonLinkElement)
  })
})
