// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { AppHeader, SiteFooter, SiteHeader } from './index.js'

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
