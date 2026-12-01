// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test } from 'vitest'

import { defineLumenSidebarItem } from './sidebar-item.js'

const mount = (attributes = '', linkAttributes = 'href="/inbox"'): { host: HTMLElement, link: HTMLElement } => {
  document.body.innerHTML = `<lumen-sidebar-item ${attributes}><a data-slot="sidebar-item-link" ${linkAttributes}><span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Inbox</span></span></a></lumen-sidebar-item>`

  const host = document.querySelector<HTMLElement>('lumen-sidebar-item')
  const link = document.querySelector<HTMLElement>('[data-slot="sidebar-item-link"]')

  if (!host || !link) throw new Error('Expected a sidebar item and its link')

  return { host, link }
}

beforeAll(() => {
  defineLumenSidebarItem()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-sidebar-item', () => {
  test('applies the shared class and leaves a plain link alone', () => {
    const { host, link } = mount()

    expect(host.className).toBe('ui-sidebar-item')
    expect(host.getAttribute('data-slot')).toBe('sidebar-item')
    expect(link.getAttribute('href')).toBe('/inbox')
    expect(link.hasAttribute('aria-current')).toBe(false)
    expect(link.hasAttribute('aria-disabled')).toBe(false)
  })

  test('sets and clears aria-current from the current attribute', () => {
    const { host, link } = mount('current')

    expect(link.getAttribute('aria-current')).toBe('page')

    host.removeAttribute('current')

    expect(link.hasAttribute('aria-current')).toBe(false)

    host.setAttribute('current', '')

    expect(link.getAttribute('aria-current')).toBe('page')

    host.setAttribute('current', 'false')

    expect(link.hasAttribute('aria-current')).toBe(false)
  })

  test('keeps aria-current the author wrote on the link', () => {
    const { host, link } = mount('', 'href="/inbox" aria-current="page"')

    host.setAttribute('current', '')

    host.removeAttribute('current')

    expect(link.getAttribute('aria-current')).toBe('page')
  })

  test('removes href while disabled and restores it afterward', () => {
    const { host, link } = mount('disabled')

    expect(link.hasAttribute('href')).toBe(false)
    expect(link.getAttribute('aria-disabled')).toBe('true')
    expect(link.getAttribute('role')).toBe('link')

    host.removeAttribute('disabled')

    expect(link.getAttribute('href')).toBe('/inbox')
    expect(link.hasAttribute('aria-disabled')).toBe(false)
    expect(link.hasAttribute('role')).toBe(false)
  })

  test('ignores a host without a link child', () => {
    document.body.innerHTML = '<lumen-sidebar-item current disabled></lumen-sidebar-item>'

    expect(document.querySelector('lumen-sidebar-item')?.className).toBe('ui-sidebar-item')
  })
})
