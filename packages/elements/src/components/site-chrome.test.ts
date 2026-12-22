// @vitest-environment jsdom
// cspell:words contentinfo
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import {
  defineLumenAppHeader,
  defineLumenSiteFooter,
  defineLumenSiteFooterGroup,
  defineLumenSiteHeader,
  LumenSiteHeaderElement
} from './site-chrome.js'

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
  <a data-slot="site-header-brand" href="/">Acme</a>
  <a href="#docs">Docs</a>
  <span>Note</span>
  <button data-slot="site-header-actions" type="button">Theme</button>
</lumen-site-header>`

beforeAll(() => {
  defineLumenSiteHeader()

  defineLumenSiteFooter()

  defineLumenSiteFooterGroup()

  defineLumenAppHeader()
})

beforeEach(() => {
  setScroll(0)
})

afterEach(() => {
  vi.restoreAllMocks()

  document.body.replaceChildren()
})

describe('lumen-site-header', () => {
  it('adopts data-slot children as parts into the shared part structure', () => {
    const header = mount(headerMarkup)

    expect(header.className).toBe('ui-site-header ui-site-header--sticky')
    expect(header.getAttribute('role')).toBe('banner')
    expect(header.hasAttribute('data-ui-site-header')).toBe(true)
    expect(header.dataset.sticky).toBe('true')
    expect(query(header, 'a.ui-site-header__brand').textContent).toBe('Acme')
    expect(query(header, 'nav.ui-site-header__nav').getAttribute('aria-label')).toBe('Main')
    expect(query(header, 'nav a').textContent).toBe('Docs')
    expect(query(header, 'button.ui-site-header__actions').textContent).toBe('Theme')
    expect(query(header, '.ui-site-header__toggle-label').textContent).toBe('Menu')
  })

  it('wires the toggle and opens and closes on click', () => {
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

  it('closes on Escape, returning focus, and when a link is activated', () => {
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

  it('reflects labels, sticky, and scroll state', () => {
    setScroll(30)

    const header = mount(
      '<lumen-site-header sticky="false" nav-label="Primary" menu-label="Navigation"><a href="/">Home</a></lumen-site-header>'
    )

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

  it('adopts children appended after upgrade', async () => {
    const header = mount('<lumen-site-header><a href="/a">A</a></lumen-site-header>')
    const action = document.createElement('button')

    action.dataset.slot = 'site-header-actions'

    action.textContent = 'Theme'

    header.append(action)

    await Promise.resolve()

    expect(action.parentElement?.dataset.slot).toBe('site-header-panel')
    expect(action.classList.contains('ui-site-header__actions')).toBe(true)
    expect(header.querySelectorAll('[data-slot="site-header-actions"]')).toHaveLength(1)
    expect(action.hidden).toBe(false)
  })

  it('restores the no-script toggle state when removed and rebinds on reconnect', () => {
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

describe('lumen-site-header collapse="sheet"', () => {
  // jsdom has no Popover API: this fake tracks open popovers and fires `toggle` like a browser.
  const openPopovers = new WeakSet<Element>()
  // jsdom never matches :popover-open, so its UA rule `[popover]:not(:popover-open)` hides the panel
  // and focus() skips everything inside it. The fake marks open popovers so this rule shows them.
  const popoverStyle = document.createElement('style')

  popoverStyle.textContent = '[popover][data-test-popover-open] { display: block; }'

  const installPopover = (): void => {
    document.head.append(popoverStyle)

    Object.defineProperty(HTMLElement.prototype, 'matches', {
      configurable: true,
      value: function matches(this: Element, selector: string): boolean {
        if (selector === ':popover-open') return openPopovers.has(this)

        return Element.prototype.matches.call(this, selector)
      }
    })

    Object.defineProperty(HTMLElement.prototype, 'showPopover', {
      configurable: true,
      value: function showPopover(this: HTMLElement): void {
        if (openPopovers.has(this)) throw new DOMException('Already open', 'InvalidStateError')

        openPopovers.add(this)

        this.setAttribute('data-test-popover-open', '')

        this.dispatchEvent(new Event('toggle'))
      }
    })

    Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
      configurable: true,
      value: function hidePopover(this: HTMLElement): void {
        if (!openPopovers.delete(this)) return

        this.removeAttribute('data-test-popover-open')

        this.dispatchEvent(new Event('toggle'))
      }
    })
  }

  const removePopover = (): void => {
    popoverStyle.remove()

    Reflect.deleteProperty(HTMLElement.prototype, 'matches')

    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
  }

  const sheetMarkup = headerMarkup.replace(
    '<lumen-site-header id="site">',
    '<lumen-site-header id="site" collapse="sheet">'
  )

  beforeEach(() => {
    installPopover()
  })

  afterEach(() => {
    removePopover()
  })

  it('renders the panel as a native popover with a leading close button', () => {
    const header = mount(sheetMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')
    const panel = query(header, '[data-slot="site-header-panel"]')
    const close = queryButton(header, '[data-slot="site-header-close"]')

    expect(header.classList.contains('ui-site-header--sheet')).toBe(true)
    expect(header.dataset.collapse).toBe('sheet')
    expect(header.hasAttribute('data-collapsible')).toBe(false)
    expect(panel.getAttribute('popover')).toBe('auto')
    expect(panel.firstElementChild).toBe(close)
    expect(toggle.hidden).toBe(false)
    expect(toggle.getAttribute('popovertarget')).toBe('site-panel')
    expect(toggle.getAttribute('aria-controls')).toBe('site-panel')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(close.type).toBe('button')
    expect(close.getAttribute('popovertarget')).toBe('site-panel')
    expect(close.getAttribute('popovertargetaction')).toBe('hide')
    expect(close.textContent).toBe('Close menu')
    expect(query(header, 'nav a').textContent).toBe('Docs')
    expect(query(panel, 'button.ui-site-header__actions').textContent).toBe('Theme')
  })

  it('mirrors the popover, moves focus in and back, and closes after a link', () => {
    const header = mount(sheetMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')
    const panel = query(header, '[data-slot="site-header-panel"]')
    const close = queryButton(header, '[data-slot="site-header-close"]')

    toggle.focus()
    panel.showPopover()

    expect(header.dataset.state).toBe('open')
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(close)

    panel.hidePopover()

    expect(header.dataset.state).toBe('closed')
    expect(document.activeElement).toBe(toggle)

    if (!(header instanceof LumenSiteHeaderElement)) throw new Error('Expected an upgraded site header')

    // The element methods drive the shared controller.
    header.open()

    expect(header.dataset.state).toBe('open')

    query(header, 'nav a').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(header.dataset.state).toBe('closed')
  })

  it('reflects close-label', () => {
    const header = mount(sheetMarkup.replace('collapse="sheet"', 'collapse="sheet" close-label="Hide navigation"'))

    expect(query(header, '[data-slot="site-header-close"]').textContent).toBe('Hide navigation')

    header.setAttribute('close-label', '  ')

    expect(query(header, '[data-slot="site-header-close"]').textContent).toBe('Close menu')
  })

  it('switches between the sheet and the inline panel when collapse changes', () => {
    const header = mount(sheetMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')
    const panel = query(header, '[data-slot="site-header-panel"]')

    header.removeAttribute('collapse')

    expect(header.classList.contains('ui-site-header--sheet')).toBe(false)
    expect(header.hasAttribute('data-collapse')).toBe(false)
    expect(panel.hasAttribute('popover')).toBe(false)
    expect(toggle.hasAttribute('popovertarget')).toBe(false)
    expect(header.querySelector('[data-slot="site-header-close"]')).toBeNull()
    expect(header.dataset.collapsible).toBe('true')

    toggle.click()

    expect(header.dataset.state).toBe('open')

    header.setAttribute('collapse', 'sheet')

    expect(header.hasAttribute('data-collapsible')).toBe(false)
    expect(header.dataset.state).toBe('closed')
    expect(panel.getAttribute('popover')).toBe('auto')
    expect(toggle.getAttribute('popovertarget')).toBe('site-panel')
    expect(panel.firstElementChild?.getAttribute('data-slot')).toBe('site-header-close')

    // The disclosure click listener is gone; only the native popover target opens the sheet now.
    toggle.click()

    expect(header.dataset.state).toBe('closed')
  })

  it('restores the no-script sheet markup when removed and rebinds on reconnect', () => {
    const header = mount(sheetMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')
    const panel = query(header, '[data-slot="site-header-panel"]')

    header.remove()

    expect(toggle.hidden).toBe(false)
    expect(toggle.hasAttribute('aria-expanded')).toBe(false)
    expect(header.hasAttribute('data-state')).toBe(false)
    expect(panel.getAttribute('popover')).toBe('auto')

    document.body.append(header)

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(header.querySelectorAll('[data-slot="site-header-close"]')).toHaveLength(1)

    panel.showPopover()

    expect(header.dataset.state).toBe('open')
  })

  it('keeps the navigation inline without popover support', () => {
    removePopover()

    const header = mount(sheetMarkup)
    const toggle = queryButton(header, '[data-ui-site-header-toggle]')

    expect(toggle.hidden).toBe(false)
    expect(toggle.hasAttribute('aria-expanded')).toBe(false)
    expect(header.hasAttribute('data-state')).toBe(false)
    expect(header.hasAttribute('data-collapsible')).toBe(false)
  })
})

describe('lumen-site-footer', () => {
  it('lays out brand, navigation groups, and legal parts', () => {
    const footer = mount(`
<lumen-site-footer>
  <a data-slot="site-footer-brand" href="/">Acme</a>
  <div data-slot="site-footer-group"><h2>Product</h2><ul><li><a href="/docs">Docs</a></li></ul></div>
  <p data-slot="site-footer-legal">© Acme</p>
</lumen-site-footer>`)

    expect(footer.className).toBe('ui-site-footer')
    expect(footer.getAttribute('role')).toBe('contentinfo')
    expect(query(footer, 'a.ui-site-footer__brand').textContent).toBe('Acme')
    expect(query(footer, 'nav.ui-site-footer__nav').getAttribute('aria-label')).toBe('Footer')
    expect(query(footer, '.ui-site-footer__nav [data-slot="site-footer-group"] h2').textContent).toBe('Product')
    expect(query(footer, 'p.ui-site-footer__legal').textContent).toBe('© Acme')
  })

  it('hides empty parts', () => {
    const footer = mount(
      '<lumen-site-footer nav-label="Links"><p data-slot="site-footer-legal">© Acme</p></lumen-site-footer>'
    )

    expect(query(footer, '[data-slot="site-footer-top"]').hidden).toBe(true)
    expect(query(footer, '[data-slot="site-footer-legal"]').hidden).toBe(false)
    expect(query(footer, '[data-slot="site-footer-colophon"]').hidden).toBe(true)
    expect(query(footer, 'nav').getAttribute('aria-label')).toBe('Links')
  })

  it('opens the bottom row with the colophon before the legal links', () => {
    const footer = mount(`
<lumen-site-footer>
  <div data-slot="site-footer-legal"><a href="/privacy">Privacy</a></div>
  <p data-slot="site-footer-colophon">© 2026 Acme</p>
</lumen-site-footer>`)
    const legal = query(footer, 'div.ui-site-footer__legal')
    const colophon = query(legal, 'p.ui-site-footer__colophon')

    expect(legal.firstElementChild).toBe(colophon)
    expect(colophon.textContent).toBe('© 2026 Acme')
    expect(legal.lastElementChild?.textContent).toBe('Privacy')
    expect(legal.hidden).toBe(false)
  })

  it('shows the bottom row for a colophon alone and hides it when both are empty', () => {
    const footer = mount('<lumen-site-footer><p data-slot="site-footer-colophon">© Acme</p></lumen-site-footer>')

    expect(query(footer, '[data-slot="site-footer-legal"]').hidden).toBe(false)
    expect(query(footer, '[data-slot="site-footer-colophon"]').hidden).toBe(false)

    const empty = mount('<lumen-site-footer><a href="/docs">Docs</a></lumen-site-footer>')

    expect(query(empty, '[data-slot="site-footer-legal"]').hidden).toBe(true)
  })
})

describe('lumen-site-footer-group', () => {
  it('generates the title and moves links into a list', () => {
    const group = mount(`
<lumen-site-footer-group heading="Product">
  <a href="/docs">Docs</a>
  <li><a href="/pricing">Pricing</a></li>
</lumen-site-footer-group>`)

    expect(group.className).toBe('ui-site-footer__group')
    expect(group.dataset.slot).toBe('site-footer-group')

    const title = query(group, 'h2.ui-site-footer__group-title')
    const list = query(group, 'ul.ui-site-footer__group-list')

    expect(group.firstElementChild).toBe(title)
    expect(title.dataset.slot).toBe('site-footer-group-title')
    expect(title.textContent).toBe('Product')
    expect(list.dataset.slot).toBe('site-footer-group-list')
    expect([...list.querySelectorAll('li > a')].map(link => link.textContent)).toEqual(['Docs', 'Pricing'])
  })

  it('reflects heading changes and clamps the heading level', () => {
    const group = mount('<lumen-site-footer-group heading="Product" heading-level="3"></lumen-site-footer-group>')

    expect(query(group, 'h3').textContent).toBe('Product')

    group.setAttribute('heading-level', '9')
    group.setAttribute('heading', 'Company')

    expect(query(group, 'h6').textContent).toBe('Company')
    expect(group.querySelector('h3')).toBeNull()

    group.removeAttribute('heading')

    expect(group.querySelector('[data-slot="site-footer-group-title"]')).toBeNull()
  })

  it('keeps an authored title and list', () => {
    const group = mount(`
<lumen-site-footer-group heading="Ignored">
  <h3 data-slot="site-footer-group-title">Resources</h3>
  <ol><li><a href="/blog">Blog</a></li></ol>
</lumen-site-footer-group>`)

    expect(group.querySelectorAll('[data-slot="site-footer-group-title"]')).toHaveLength(1)
    expect(query(group, 'h3').textContent).toBe('Resources')
    expect(query(group, 'ol').className).toBe('ui-site-footer__group-list')
    expect(group.querySelector('ul')).toBeNull()
  })

  it('moves links appended after the upgrade into the list', async () => {
    const group = mount('<lumen-site-footer-group heading="Product"></lumen-site-footer-group>')
    const link = document.createElement('a')

    link.href = '/changelog'
    link.textContent = 'Changelog'
    group.append(link)

    await Promise.resolve()

    expect(link.parentElement?.parentElement).toBe(query(group, 'ul'))
  })

  it('sits in the footer navigation as a group', () => {
    const footer = mount(`
<lumen-site-footer>
  <lumen-site-footer-group heading="Product"><a href="/docs">Docs</a></lumen-site-footer-group>
</lumen-site-footer>`)

    expect(query(footer, 'nav.ui-site-footer__nav > lumen-site-footer-group h2').textContent).toBe('Product')
  })
})

describe('lumen-app-header', () => {
  it('places leading, title, status, and actions parts', () => {
    const header = mount(`
<lumen-app-header sticky>
  <button data-slot="app-header-leading" type="button">Sidebar</button>
  <h1>Billing</h1>
  <span data-slot="app-header-status">Live</span>
  <button data-slot="app-header-actions" type="button">Invite</button>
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

  it('defaults to non-sticky and hides empty optional parts', () => {
    const header = mount('<lumen-app-header>Billing</lumen-app-header>')

    expect(header.className).toBe('ui-app-header')
    expect(header.dataset.sticky).toBe('false')
    expect(query(header, '.ui-app-header__title').textContent).toBe('Billing')
    expect(query(header, '.ui-app-header__leading').hidden).toBe(true)
    expect(query(header, '.ui-app-header__status').hidden).toBe(true)
    expect(query(header, '.ui-app-header__actions').hidden).toBe(true)
  })
})

describe('page chrome child contract and landmarks', () => {
  it('ignores the light-DOM slot attribute and sends those children to the default part', () => {
    const header = mount('<lumen-site-header><a slot="brand" href="/">Acme</a></lumen-site-header>')

    expect(query(header, 'nav a').textContent).toBe('Acme')
    expect(query(header, '[data-slot="site-header-brand"]').hidden).toBe(true)
  })

  it('nests a second authored element for an already adopted part', () => {
    const footer = mount(`
<lumen-site-footer>
  <div data-slot="site-footer-legal">© Acme</div>
  <a data-slot="site-footer-legal" href="/privacy">Privacy</a>
</lumen-site-footer>`)
    const legal = query(footer, '.ui-site-footer__legal')

    expect(legal.tagName).toBe('DIV')
    expect(query(legal, 'a').textContent).toBe('Privacy')
    expect(footer.querySelectorAll('.ui-site-footer__legal')).toHaveLength(1)
  })

  it('adopts app header parts in place and keeps the part order', async () => {
    const header = mount('<lumen-app-header><h1>Billing</h1></lumen-app-header>')
    const status = document.createElement('span')

    status.dataset.slot = 'app-header-status'

    status.textContent = 'Live'

    header.append(status)

    await Promise.resolve()

    expect([...header.children].map(child => child.getAttribute('data-slot'))).toEqual([
      'app-header-leading',
      'app-header-title',
      'app-header-status',
      'app-header-actions'
    ])
    expect(header.children[2]).toBe(status)
    expect(status.classList.contains('ui-app-header__status')).toBe(true)
    expect(status.hidden).toBe(false)
  })

  it('exposes banner and contentinfo only when scoped to the page body', () => {
    document.body.innerHTML = `
<lumen-site-header><a href="/">Home</a></lumen-site-header>
<lumen-app-header>Billing</lumen-app-header>
<lumen-site-footer><p data-slot="site-footer-legal">© Acme</p></lumen-site-footer>`

    expect(query(document.body, 'lumen-site-header').getAttribute('role')).toBe('banner')
    expect(query(document.body, 'lumen-app-header').getAttribute('role')).toBe('banner')
    expect(query(document.body, 'lumen-site-footer').getAttribute('role')).toBe('contentinfo')

    document.body.innerHTML = `
<main>
  <lumen-app-header>Billing</lumen-app-header>
  <article><lumen-site-header><a href="/">Home</a></lumen-site-header></article>
  <div role="region" aria-label="Preview"><lumen-site-footer></lumen-site-footer></div>
</main>`

    for (const selector of ['lumen-site-header', 'lumen-app-header', 'lumen-site-footer']) {
      expect(query(document.body, selector).hasAttribute('role')).toBe(false)
    }
  })

  it('removes only the landmark role it applied and keeps an author role', () => {
    const header = mount('<lumen-site-header><a href="/">Home</a></lumen-site-header>')

    expect(header.getAttribute('role')).toBe('banner')

    const section = document.createElement('section')

    document.body.append(section)

    section.append(header)

    expect(header.hasAttribute('role')).toBe(false)

    const authored = mount('<lumen-app-header role="toolbar">Billing</lumen-app-header>')

    expect(authored.getAttribute('role')).toBe('toolbar')

    const main = document.createElement('main')

    document.body.append(main)

    main.append(authored)

    expect(authored.getAttribute('role')).toBe('toolbar')
  })

  it('waits for parsed children when defined before the document finishes loading', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')

    const footer = document.createElement('lumen-site-footer')

    document.body.append(footer)

    expect(footer.querySelector('[data-slot="site-footer-inner"]')).toBeNull()

    footer.innerHTML = '<a data-slot="site-footer-brand" href="/">Acme</a><p data-slot="site-footer-legal">© Acme</p>'

    vi.restoreAllMocks()

    document.dispatchEvent(new Event('DOMContentLoaded'))

    expect(query(footer, 'a.ui-site-footer__brand').textContent).toBe('Acme')
    expect(query(footer, 'p.ui-site-footer__legal').hidden).toBe(false)
  })
})

test('updates structured links without discarding authored navigation', () => {
  const host = mount(
    '<lumen-site-header><a href="/about">About</a><nav data-slot="site-header-collapsed">Mobile</nav></lumen-site-header>'
  )

  host.setAttribute('items', JSON.stringify([{ label: 'Learn', children: [{ label: 'Guide', href: '/docs/' }] }]))
  host.setAttribute('current-path', '/docs')
  expect(query(host, 'details a').getAttribute('aria-current')).toBe('page')
  expect(query(host, '[data-slot="site-header-nav"]').hasAttribute('data-has-collapsed')).toBe(true)
  host.setAttribute('items', '[]')
  expect(host.querySelector('details')).toBeNull()
  expect(query(host, 'a[href="/about"]').textContent).toBe('About')
})
