// @vitest-environment jsdom
// cspell:words contentinfo
import { afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'

import { defineLumenAppHeader, defineLumenSiteFooter, defineLumenSiteHeader } from './site-chrome.js'

const mount = (html: string): HTMLElement => {
  document.body.innerHTML = html

  const element = document.body.firstElementChild

  if (!(element instanceof HTMLElement)) throw new Error('Expected a mounted element')

  return element
}

const query = (root: ParentNode, selector: string): HTMLElement => {
  const element = root.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const queryButton = (root: ParentNode, selector: string): HTMLButtonElement => {
  const element = query(root, selector)

  if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected ${selector} to be a button`)

  return element
}

const setScroll = (value: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value })
}

const headerMarkup = `
<lumen-site-header id="site">
  <a slot="brand" href="/">Acme</a>
  <a href="#docs">Docs</a>
  <span>Note</span>
  <button slot="actions" type="button">Theme</button>
</lumen-site-header>`

beforeAll(() => {
  defineLumenSiteHeader()

  defineLumenSiteFooter()

  defineLumenAppHeader()
})

beforeEach(() => {
  setScroll(0)
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-site-header', () => {
  test('distributes slotted children into the shared part structure', () => {
    const header = mount(headerMarkup)

    expect(header.className).toBe('ui-site-header ui-site-header--sticky')
    expect(header.getAttribute('role')).toBe('banner')
    expect(header.hasAttribute('data-ui-site-header')).toBe(true)
    expect(header.dataset.sticky).toBe('true')
    expect(query(header, '[data-slot="site-header-brand"] a').textContent).toBe('Acme')
    expect(query(header, 'nav.ui-site-header__nav').getAttribute('aria-label')).toBe('Main')
    expect(query(header, 'nav a').textContent).toBe('Docs')
    expect(query(header, '[data-slot="site-header-actions"] button').textContent).toBe('Theme')
    expect(query(header, '.ui-site-header__toggle-label').textContent).toBe('Menu')
  })

  test('wires the toggle and opens and closes on click', () => {
    const header = mount(headerMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')
    const panel = query(header, '[data-slot="site-header-panel"]')

    expect(toggle.hidden).toBe(false)
    expect(panel.id).toBe('site-panel')
    expect(toggle.getAttribute('aria-controls')).toBe('site-panel')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    toggle.click()

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(header.dataset.state).toBe('open')

    toggle.click()

    expect(header.dataset.state).toBe('closed')
  })

  test('closes on Escape, returning focus, and when a link is activated', () => {
    const header = mount(headerMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')
    const link = query(header, 'nav a')

    toggle.click()
    link.focus()
    link.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)

    toggle.click()
    query(header, 'nav span').click()

    expect(header.dataset.state).toBe('open')

    link.click()

    expect(header.dataset.state).toBe('closed')
  })

  test('reflects labels, sticky, and scroll state', () => {
    setScroll(30)

    const header = mount('<lumen-site-header sticky="false" nav-label="Primary" menu-label="Navigation"><a href="/">Home</a></lumen-site-header>')

    expect(header.classList.contains('ui-site-header--sticky')).toBe(false)
    expect(header.dataset.sticky).toBe('false')
    expect(header.hasAttribute('data-scrolled')).toBe(true)
    expect(query(header, 'nav').getAttribute('aria-label')).toBe('Primary')
    expect(query(header, '.ui-site-header__toggle-label').textContent).toBe('Navigation')
    expect(query(header, '[data-slot="site-header-brand"]').hidden).toBe(true)
    expect(query(header, '[data-slot="site-header-actions"]').hidden).toBe(true)

    header.setAttribute('nav-label', 'Site')

    expect(query(header, 'nav').getAttribute('aria-label')).toBe('Site')
  })

  test('adopts children appended after upgrade', async () => {
    const header = mount('<lumen-site-header><a href="/a">A</a></lumen-site-header>')
    const action = document.createElement('button')

    action.slot = 'actions'

    header.append(action)

    await Promise.resolve()

    expect(action.parentElement?.dataset.slot).toBe('site-header-actions')
    expect(query(header, '[data-slot="site-header-actions"]').hidden).toBe(false)
  })

  test('restores the no-script toggle state when removed and rebinds on reconnect', () => {
    const header = mount(headerMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')

    header.remove()

    expect(toggle.hidden).toBe(true)

    document.body.append(header)

    expect(toggle.hidden).toBe(false)
    expect(header.querySelectorAll('[data-slot="site-header-inner"]')).toHaveLength(1)

    toggle.click()

    expect(header.dataset.state).toBe('open')
  })
})

describe('lumen-site-footer', () => {
  test('lays out brand, navigation groups, and legal parts', () => {
    const footer = mount(`
<lumen-site-footer>
  <a slot="brand" href="/">Acme</a>
  <div data-slot="site-footer-group"><h2>Product</h2><ul><li><a href="/docs">Docs</a></li></ul></div>
  <p slot="legal">© Acme</p>
</lumen-site-footer>`)

    expect(footer.className).toBe('ui-site-footer')
    expect(footer.getAttribute('role')).toBe('contentinfo')
    expect(query(footer, '.ui-site-footer__brand a').textContent).toBe('Acme')
    expect(query(footer, 'nav.ui-site-footer__nav').getAttribute('aria-label')).toBe('Footer')
    expect(query(footer, '.ui-site-footer__nav [data-slot="site-footer-group"] h2').textContent).toBe('Product')
    expect(query(footer, '.ui-site-footer__legal p').textContent).toBe('© Acme')
  })

  test('hides empty parts', () => {
    const footer = mount('<lumen-site-footer nav-label="Links"><p slot="legal">© Acme</p></lumen-site-footer>')

    expect(query(footer, '[data-slot="site-footer-top"]').hidden).toBe(true)
    expect(query(footer, '[data-slot="site-footer-legal"]').hidden).toBe(false)
    expect(query(footer, 'nav').getAttribute('aria-label')).toBe('Links')
  })
})

describe('lumen-app-header', () => {
  test('places leading, title, status, and actions parts', () => {
    const header = mount(`
<lumen-app-header sticky>
  <button slot="leading" type="button">Sidebar</button>
  <h1>Billing</h1>
  <span slot="status">Live</span>
  <button slot="actions" type="button">Invite</button>
</lumen-app-header>`)

    expect(header.className).toBe('ui-app-header ui-app-header--sticky')
    expect(header.dataset.sticky).toBe('true')
    expect([...header.children].map(child => child.getAttribute('data-slot'))).toEqual([
      'app-header-leading',
      'app-header-title',
      'app-header-status',
      'app-header-actions'
    ])
    expect(query(header, '.ui-app-header__title h1').textContent).toBe('Billing')
    expect(query(header, '.ui-app-header__status').textContent).toBe('Live')
  })

  test('defaults to non-sticky and hides empty optional parts', () => {
    const header = mount('<lumen-app-header>Billing</lumen-app-header>')

    expect(header.className).toBe('ui-app-header')
    expect(header.dataset.sticky).toBe('false')
    expect(query(header, '.ui-app-header__title').textContent).toBe('Billing')
    expect(query(header, '.ui-app-header__leading').hidden).toBe(true)
    expect(query(header, '.ui-app-header__status').hidden).toBe(true)
    expect(query(header, '.ui-app-header__actions').hidden).toBe(true)
  })
})
