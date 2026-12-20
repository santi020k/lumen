// @vitest-environment jsdom

import type { LumenHeadingLevel } from '@santi020k/lumen-core'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { AppHeader, LanguageToggle, SiteFooter, SiteFooterGroup, SiteHeader } from './index.js'

// Untyped callers can pass any number; the component clamps it like the other adapters.
const invalidLevel = (value: number): LumenHeadingLevel => value as LumenHeadingLevel

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

const setScroll = (value: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value })
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  setScroll(0)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

const query = (selector: string): HTMLElement => {
  const element = container.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const queryButton = (selector: string): HTMLButtonElement => {
  const element = query(selector)

  if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected ${selector} to be a button`)

  return element
}

const renderHeader = (): void => {
  act(() => {
    root.render(
      <SiteHeader actions={<button type="button">Theme</button>} brand={<a href="/">Acme</a>} id="site">
        <a href="#docs">Docs</a>
        <span>Note</span>
      </SiteHeader>
    )
  })
}

const press = (target: HTMLElement, key: string): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key })

  act(() => {
    target.dispatchEvent(event)
  })

  return event
}

describe('SiteHeader', () => {
  it('renders translated routes and accessible disclosures before hydration', () => {
    container.innerHTML = renderToStaticMarkup(
      <SiteHeader
        items={[{ label: 'Explore', children: [{ href: '/guide/', label: 'Guide' }] }]}
        currentPath="/guide"
        collapsed={<a href="/mobile">Menu</a>}
        actions={
          <LanguageToggle
            variant="segmented"
            value="es"
            locales={[
              { label: 'English', value: 'en', href: '/en' },
              { label: 'Español', value: 'es', href: '/es' }
            ]}
          />
        }
      />
    )
    expect(query('summary').textContent).toBe('Explore')
    expect(query('details a').getAttribute('aria-current')).toBe('page')
    expect(query('[data-slot="site-header-collapsed"] a').textContent).toBe('Menu')
    expect(query('a[hreflang="es"]').getAttribute('lang')).toBe('es')
    expect(query('a[hreflang="es"]').getAttribute('aria-current')).toBe('page')
    expect(container.querySelector('[data-ui-language-toggle]')).toBeNull()
  })

  it('server markup keeps the navigation visible and the toggle hidden', () => {
    const markup = renderToStaticMarkup(
      <SiteHeader brand={<a href="/">Acme</a>} id="site">
        <a href="/docs">Docs</a>
      </SiteHeader>
    )

    expect(markup).toContain('class="ui-site-header ui-site-header--sticky"')
    expect(markup).toContain('data-ui-site-header="true"')
    expect(markup).toContain('data-ui-owner="react"')
    expect(markup).not.toContain('data-collapsible')
    expect(markup).not.toContain('data-state')
    expect(markup).toMatch(
      /<button aria-controls="site-panel" aria-expanded="false" class="ui-site-header__toggle"[^>]* hidden=""/u
    )
    expect(markup).toContain(
      '<div class="ui-site-header__panel" data-slot="site-header-panel" id="site-panel"><nav aria-label="Main"'
    )
    expect(markup).toContain('<span class="ui-site-header__toggle-label">Menu</span>')
    expect(markup).not.toContain('site-header-actions')
  })

  it('honors labels and the non-sticky option', () => {
    const markup = renderToStaticMarkup(<SiteHeader menuLabel="Navigation" navLabel="Primary" sticky={false} />)

    expect(markup).toContain('class="ui-site-header"')
    expect(markup).toContain('data-sticky="false"')
    expect(markup).toContain('aria-label="Primary"')
    expect(markup).toContain('>Navigation</span>')
  })

  it('enhances after mount and toggles the disclosure on click', () => {
    renderHeader()

    const header = query('[data-ui-site-header]')
    const toggle = queryButton('[data-ui-site-header-toggle]')

    expect(toggle.hidden).toBe(false)
    expect(header.dataset.collapsible).toBe('true')
    expect(header.dataset.state).toBe('closed')
    expect(toggle.getAttribute('aria-controls')).toBe(query('[data-slot="site-header-panel"]').id)

    act(() => {
      toggle.click()
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(header.dataset.state).toBe('open')

    act(() => {
      toggle.click()
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
  })

  it('closes on Escape and returns focus to the toggle', () => {
    renderHeader()

    const toggle = queryButton('[data-ui-site-header-toggle]')
    const action = queryButton('[data-slot="site-header-actions"] button')

    expect(press(toggle, 'Escape').defaultPrevented).toBe(false)

    act(() => {
      toggle.click()
    })
    action.focus()

    expect(press(action, 'Escape').defaultPrevented).toBe(true)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
  })

  it('closes when a link is activated, but not for other content', () => {
    renderHeader()

    const toggle = queryButton('[data-ui-site-header-toggle]')

    act(() => {
      toggle.click()
    })
    act(() => {
      query('nav span').click()
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('true')

    act(() => {
      query('nav a').click()
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
  })

  it('closes when resized wide enough to hide the toggle', () => {
    renderHeader()

    const toggle = queryButton('[data-ui-site-header-toggle]')

    act(() => {
      toggle.click()
    })
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('true')

    toggle.style.display = 'none'

    act(() => {
      window.dispatchEvent(new Event('resize'))
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
  })

  it('reflects page scroll in data-scrolled', () => {
    renderHeader()

    const header = query('[data-ui-site-header]')

    expect(header.hasAttribute('data-scrolled')).toBe(false)

    setScroll(40)

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(header.hasAttribute('data-scrolled')).toBe(true)

    setScroll(0)

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(header.hasAttribute('data-scrolled')).toBe(false)
  })
})

describe('SiteHeader collapse="sheet"', () => {
  // jsdom has no Popover API: this fake tracks open popovers and fires `toggle` like a browser.
  const openPopovers = new WeakSet<Element>()
  // jsdom never matches :popover-open, so its UA rule `[popover]:not(:popover-open)` hides the panel
  // and focus() skips everything inside it. The fake marks open popovers so this rule shows them.
  const popoverStyle = document.createElement('style')

  popoverStyle.textContent = '[popover][data-test-popover-open] { display: block; }'

  const parse = (markup: string): DocumentFragment => {
    const template = document.createElement('template')

    template.innerHTML = markup

    return template.content
  }

  const renderSheet = (closeLabel = 'Close menu'): void => {
    act(() => {
      root.render(
        <SiteHeader
          actions={<button type="button">Theme</button>}
          brand={<a href="/">Acme</a>}
          closeLabel={closeLabel}
          collapse="sheet"
          id="site"
        >
          <a href="#docs">Docs</a>
          <span>Note</span>
        </SiteHeader>
      )
    })
  }

  beforeEach(() => {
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
  })

  afterEach(() => {
    popoverStyle.remove()

    Reflect.deleteProperty(HTMLElement.prototype, 'matches')

    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
  })

  it('server markup is a working popover sheet before hydration', () => {
    const fragment = parse(
      renderToStaticMarkup(
        <SiteHeader
          actions={<button type="button">Theme</button>}
          brand={<a href="/">Acme</a>}
          collapse="sheet"
          id="site"
        >
          <a href="/docs">Docs</a>
        </SiteHeader>
      )
    )
    const header = fragment.querySelector('header')
    const toggle = fragment.querySelector('[data-ui-site-header-toggle]')
    const panel = fragment.querySelector('[data-slot="site-header-panel"]')
    const close = fragment.querySelector('[data-slot="site-header-close"]')

    expect(header?.className).toBe('ui-site-header ui-site-header--sticky ui-site-header--sheet')
    expect(header?.getAttribute('data-collapse')).toBe('sheet')
    expect(header?.getAttribute('data-ui-owner')).toBe('react')
    expect(header?.hasAttribute('data-state')).toBe(false)
    expect(header?.hasAttribute('data-collapsible')).toBe(false)
    expect(toggle?.hasAttribute('hidden')).toBe(false)
    expect(toggle?.hasAttribute('aria-expanded')).toBe(false)
    expect(toggle?.getAttribute('aria-controls')).toBe('site-panel')
    expect(toggle?.getAttribute('popovertarget')).toBe('site-panel')
    expect(panel?.getAttribute('popover')).toBe('auto')
    expect(panel?.firstElementChild).toBe(close)
    expect(close?.getAttribute('type')).toBe('button')
    expect(close?.getAttribute('popovertarget')).toBe('site-panel')
    expect(close?.getAttribute('popovertargetaction')).toBe('hide')
    expect(close?.textContent).toBe('Close menu')
    expect(panel?.querySelector('[data-slot="site-header-actions"]')?.textContent).toBe('Theme')
  })

  it('keeps the default panel markup free of the popover contract', () => {
    const markup = renderToStaticMarkup(
      <SiteHeader collapse="panel" id="site">
        <a href="/docs">Docs</a>
      </SiteHeader>
    )

    expect(markup).not.toMatch(/popover/iu)
    expect(markup).not.toContain('site-header-close')
    expect(markup).not.toContain('data-collapse')
  })

  it('mirrors the popover state and moves focus in and back out', () => {
    renderSheet()

    const header = query('[data-ui-site-header]')
    const toggle = queryButton('[data-ui-site-header-toggle]')
    const panel = query('[data-slot="site-header-panel"]')
    const close = queryButton('[data-slot="site-header-close"]')

    expect(toggle.hidden).toBe(false)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(header.dataset.state).toBe('closed')
    expect(header.hasAttribute('data-collapsible')).toBe(false)

    toggle.focus()

    act(() => {
      panel.showPopover()
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(header.dataset.state).toBe('open')
    expect(document.activeElement).toBe(close)

    act(() => {
      panel.hidePopover()
    })

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
  })

  it('closes after a link is followed and when the header widens', () => {
    renderSheet()

    const header = query('[data-ui-site-header]')
    const toggle = queryButton('[data-ui-site-header-toggle]')
    const panel = query('[data-slot="site-header-panel"]')

    act(() => {
      panel.showPopover()
    })
    act(() => {
      query('nav span').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    expect(header.dataset.state).toBe('open')

    act(() => {
      query('nav a').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })

    expect(header.dataset.state).toBe('closed')

    act(() => {
      panel.showPopover()
    })

    toggle.style.display = 'none'

    act(() => {
      window.dispatchEvent(new Event('resize'))
    })

    expect(header.dataset.state).toBe('closed')
  })

  it('names the close button', () => {
    renderSheet('Hide navigation')

    expect(query('[data-slot="site-header-close"]').textContent).toBe('Hide navigation')
  })

  it('tracks page scroll through the shared controller', () => {
    renderSheet()

    const header = query('[data-ui-site-header]')

    setScroll(40)

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(header.hasAttribute('data-scrolled')).toBe(true)
  })

  it('releases the controller when the header stops collapsing into a sheet', () => {
    renderSheet()

    const sheetHeader = query('[data-ui-site-header]')
    const sheetPanel = query('[data-slot="site-header-panel"]')

    act(() => {
      root.render(
        <SiteHeader id="site">
          <a href="#docs">Docs</a>
        </SiteHeader>
      )
    })

    const header = query('[data-ui-site-header]')

    expect(header.dataset.collapsible).toBe('true')
    expect(header.hasAttribute('data-collapse')).toBe(false)
    expect(query('[data-slot="site-header-panel"]').hasAttribute('popover')).toBe(false)
    expect(container.querySelector('[data-slot="site-header-close"]')).toBeNull()
    expect(sheetHeader.hasAttribute('data-state')).toBe(false)

    sheetPanel.showPopover()

    expect(sheetHeader.hasAttribute('data-state')).toBe(false)
  })
})

describe('SiteFooter', () => {
  it('renders brand, navigation groups, and legal parts', () => {
    const markup = renderToStaticMarkup(
      <SiteFooter brand={<a href="/">Acme</a>} legal={<p>© Acme</p>}>
        <div data-slot="site-footer-group">
          <h2>Product</h2>
          <ul>
            <li>
              <a href="/docs">Docs</a>
            </li>
          </ul>
        </div>
      </SiteFooter>
    )

    expect(markup).toMatch(/^<footer class="ui-site-footer" data-slot="site-footer">/u)
    expect(markup).toContain('<div class="ui-site-footer__brand" data-slot="site-footer-brand">')
    expect(markup).toContain('<nav aria-label="Footer" class="ui-site-footer__nav" data-slot="site-footer-nav">')
    expect(markup).toContain('<div class="ui-site-footer__legal" data-slot="site-footer-legal"><p>© Acme</p></div>')
  })

  it('omits empty parts', () => {
    const markup = renderToStaticMarkup(<SiteFooter className="extra" legal="© Acme" />)

    expect(markup).toBe(
      '<footer class="ui-site-footer extra" data-slot="site-footer"><div class="ui-site-footer__inner" data-slot="site-footer-inner"><div class="ui-site-footer__legal" data-slot="site-footer-legal">© Acme</div></div></footer>'
    )
  })

  it('opens the bottom row with the colophon before the legal links', () => {
    const markup = renderToStaticMarkup(
      <SiteFooter colophon="© 2026 Acme. Built with Lumen." legal={<a href="/privacy">Privacy</a>} />
    )

    expect(markup).toContain(
      '<div class="ui-site-footer__legal" data-slot="site-footer-legal"><div class="ui-site-footer__colophon" data-slot="site-footer-colophon">© 2026 Acme. Built with Lumen.</div><a href="/privacy">Privacy</a></div>'
    )
  })

  it('renders the bottom row for a colophon alone', () => {
    expect(renderToStaticMarkup(<SiteFooter colophon="© Acme" />)).toBe(
      '<footer class="ui-site-footer" data-slot="site-footer"><div class="ui-site-footer__inner" data-slot="site-footer-inner"><div class="ui-site-footer__legal" data-slot="site-footer-legal"><div class="ui-site-footer__colophon" data-slot="site-footer-colophon">© Acme</div></div></div></footer>'
    )
  })
})

describe('SiteFooterGroup', () => {
  it('renders a titled list of links', () => {
    expect(
      renderToStaticMarkup(
        <SiteFooterGroup
          className="extra"
          links={[
            { href: '/docs', label: 'Docs' },
            { href: 'javascript:alert(1)', label: 'Unsafe' },
            { href: '/pricing', label: ' ' }
          ]}
          title="Product"
        />
      )
    ).toBe(
      '<div class="ui-site-footer__group extra" data-slot="site-footer-group"><h2 class="ui-site-footer__group-title" data-slot="site-footer-group-title">Product</h2><ul class="ui-site-footer__group-list" data-slot="site-footer-group-list"><li><a href="/docs">Docs</a></li></ul></div>'
    )
  })

  it('renders authored items and clamps the heading level', () => {
    const markup = renderToStaticMarkup(
      <SiteFooterGroup headingLevel={3} title="Company">
        <li>
          <a href="/about">About</a>
        </li>
      </SiteFooterGroup>
    )

    expect(markup).toContain('<h3 class="ui-site-footer__group-title" data-slot="site-footer-group-title">Company</h3>')
    expect(markup).toContain('<li><a href="/about">About</a></li>')
    expect(renderToStaticMarkup(<SiteFooterGroup headingLevel={invalidLevel(9)} title="Legal" />)).toContain('<h6')
  })

  it('sits in the footer navigation', () => {
    const markup = renderToStaticMarkup(
      <SiteFooter>
        <SiteFooterGroup links={[{ href: '/docs', label: 'Docs' }]} title="Product" />
      </SiteFooter>
    )

    expect(markup).toContain(
      '<nav aria-label="Footer" class="ui-site-footer__nav" data-slot="site-footer-nav"><div class="ui-site-footer__group" data-slot="site-footer-group">'
    )
  })
})

describe('AppHeader', () => {
  it('renders leading, title, status, and actions parts in order', () => {
    const markup = renderToStaticMarkup(
      <AppHeader
        actions={<button type="button">Invite</button>}
        leading={<button type="button">Sidebar</button>}
        status="Live"
        sticky
      >
        <h1>Billing</h1>
      </AppHeader>
    )

    expect(markup).toBe(
      '<header class="ui-app-header ui-app-header--sticky" data-slot="app-header" data-sticky="true">' +
        '<div class="ui-app-header__leading" data-slot="app-header-leading"><button type="button">Sidebar</button></div>' +
        '<div class="ui-app-header__title" data-slot="app-header-title"><h1>Billing</h1></div>' +
        '<div class="ui-app-header__status" data-slot="app-header-status">Live</div>' +
        '<div class="ui-app-header__actions" data-slot="app-header-actions"><button type="button">Invite</button></div>' +
        '</header>'
    )
  })

  it('defaults to non-sticky and keeps only the title part', () => {
    expect(renderToStaticMarkup(<AppHeader>Billing</AppHeader>)).toBe(
      '<header class="ui-app-header" data-slot="app-header" data-sticky="false"><div class="ui-app-header__title" data-slot="app-header-title">Billing</div></header>'
    )
  })
})
