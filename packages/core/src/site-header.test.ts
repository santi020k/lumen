// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, test } from 'vitest'

import {
  createLumenSiteHeaderController,
  isLumenSiteHeaderScrolled,
  type LumenSiteHeaderController,
  lumenSiteHeaderScrollHideTolerance,
  lumenSiteHeaderScrollThreshold,
  resolveLumenSiteHeaderCollapse,
  resolveLumenSiteHeaderItems,
  resolveLumenSiteHeaderScrollHide
} from './site-header.js'

const markup = `
<header class="ui-site-header" data-ui-site-header>
  <div data-slot="site-header-inner">
    <div data-slot="site-header-brand"><a href="/">Acme</a></div>
    <button type="button" data-ui-site-header-toggle aria-expanded="false" hidden>Menu</button>
    <div data-slot="site-header-panel">
      <nav aria-label="Main" data-slot="site-header-nav"><a href="/docs">Docs</a><span>Note</span></nav>
      <div data-slot="site-header-actions"><button type="button">Theme</button></div>
    </div>
  </div>
</header>`

const controllers: LumenSiteHeaderController[] = []

const setScroll = (value: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value })
}

const mount = (): { root: HTMLElement; toggle: HTMLButtonElement; panel: HTMLElement } => {
  document.body.innerHTML = markup

  const root = document.querySelector<HTMLElement>('[data-ui-site-header]')
  const toggle = document.querySelector<HTMLButtonElement>('[data-ui-site-header-toggle]')
  const panel = document.querySelector<HTMLElement>('[data-slot="site-header-panel"]')

  if (!root || !toggle || !panel) throw new Error('Expected site header fixture')

  controllers.push(createLumenSiteHeaderController(root))

  return { panel, root, toggle }
}

const pressEscape = (target: HTMLElement): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

  target.dispatchEvent(event)

  return event
}

beforeEach(() => {
  setScroll(0)
})

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy()

  document.body.replaceChildren()
})

describe('isLumenSiteHeaderScrolled', () => {
  it('reports scrolled only past the threshold', () => {
    expect(isLumenSiteHeaderScrolled(0)).toBe(false)
    expect(isLumenSiteHeaderScrolled(lumenSiteHeaderScrollThreshold)).toBe(false)
    expect(isLumenSiteHeaderScrolled(lumenSiteHeaderScrollThreshold + 1)).toBe(true)
    expect(isLumenSiteHeaderScrolled(Number.NaN)).toBe(false)
    expect(isLumenSiteHeaderScrolled(30, 40)).toBe(false)
  })
})

describe('resolveLumenSiteHeaderScrollHide', () => {
  const shown = { anchor: 0, hidden: false }

  it('hides on the way down past the header and shows on the way up', () => {
    const down = resolveLumenSiteHeaderScrollHide(shown, { headerHeight: 64, scrollY: 200 })

    expect(down).toEqual({ anchor: 200, hidden: true })
    expect(resolveLumenSiteHeaderScrollHide(down, { headerHeight: 64, scrollY: 150 })).toEqual({
      anchor: 150,
      hidden: false
    })
  })

  it('stays shown above the header and while pinned', () => {
    expect(resolveLumenSiteHeaderScrollHide(shown, { headerHeight: 64, scrollY: 60 }).hidden).toBe(false)
    expect(resolveLumenSiteHeaderScrollHide(shown, { headerHeight: 64, pinned: true, scrollY: 400 })).toEqual({
      anchor: 400,
      hidden: false
    })
  })

  it('ignores travel shorter than the tolerance, measured from the last decision', () => {
    const hidden = { anchor: 300, hidden: true }
    const nudge = resolveLumenSiteHeaderScrollHide(hidden, {
      headerHeight: 64,
      scrollY: 300 - lumenSiteHeaderScrollHideTolerance + 1
    })

    expect(nudge).toBe(hidden)
    expect(
      resolveLumenSiteHeaderScrollHide(nudge, { headerHeight: 64, scrollY: 300 - lumenSiteHeaderScrollHideTolerance })
        .hidden
    ).toBe(false)
  })

  it('shows the header for unreadable scroll positions and heights', () => {
    expect(
      resolveLumenSiteHeaderScrollHide({ anchor: 10, hidden: true }, { headerHeight: 64, scrollY: Number.NaN })
    ).toEqual({
      anchor: 10,
      hidden: false
    })
    expect(resolveLumenSiteHeaderScrollHide(shown, { headerHeight: Number.NaN, scrollY: 200 }).hidden).toBe(true)
  })
})

describe('createLumenSiteHeaderController', () => {
  it('reveals the toggle and wires it to a generated panel id', () => {
    const { panel, root, toggle } = mount()

    expect(toggle.hidden).toBe(false)
    expect(panel.id).toMatch(/^ui-site-header-panel-\d+$/u)
    expect(toggle.getAttribute('aria-controls')).toBe(panel.id)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(root.dataset.collapsible).toBe('true')
    expect(root.dataset.state).toBe('closed')
  })

  it('opens and closes from the toggle', () => {
    const { root, toggle } = mount()

    toggle.click()

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(root.dataset.state).toBe('open')

    toggle.click()

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(root.dataset.state).toBe('closed')
  })

  it('keeps Escape in the panel after a click that does not focus the toggle', () => {
    const { toggle } = mount()
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    toggle.click()
    expect(document.activeElement).toBe(toggle)
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
    outside.remove()
  })

  it('closes on Escape and returns focus to the toggle', () => {
    const { root, toggle } = mount()
    const action = root.querySelector<HTMLButtonElement>('[data-slot="site-header-actions"] button')

    toggle.click()
    action?.focus()

    const event = pressEscape(action ?? root)

    expect(event.defaultPrevented).toBe(true)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
  })

  it('ignores Escape while closed so other handlers keep it', () => {
    const { toggle } = mount()

    expect(pressEscape(toggle).defaultPrevented).toBe(false)
  })

  it('closes when a link inside the panel is activated, but not for other content', () => {
    const { root, toggle } = mount()
    const note = root.querySelector<HTMLElement>('nav span')
    const link = root.querySelector<HTMLAnchorElement>('nav a')

    link?.addEventListener('click', event => {
      event.preventDefault()
    })

    toggle.click()
    note?.click()

    expect(root.dataset.state).toBe('open')

    link?.click()

    expect(root.dataset.state).toBe('closed')
  })

  it('closes when the header becomes wide enough to hide the toggle', () => {
    const { root, toggle } = mount()

    toggle.click()
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('open')

    toggle.style.display = 'none'
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('closed')
  })

  it('sets data-scrolled once the page scrolls past the threshold', () => {
    setScroll(20)

    const { root } = mount()

    expect(root.hasAttribute('data-scrolled')).toBe(true)

    setScroll(0)
    window.dispatchEvent(new Event('scroll'))

    expect(root.hasAttribute('data-scrolled')).toBe(false)

    setScroll(lumenSiteHeaderScrollThreshold + 1)
    window.dispatchEvent(new Event('scroll'))

    expect(root.hasAttribute('data-scrolled')).toBe(true)
  })

  it('hides a data-hide-on-scroll header on the way down unless it holds focus', () => {
    const { root, toggle } = mount()

    root.toggleAttribute('data-hide-on-scroll', true)
    setScroll(400)
    window.dispatchEvent(new Event('scroll'))

    expect(root.hasAttribute('data-scroll-hidden')).toBe(true)

    setScroll(380)
    window.dispatchEvent(new Event('scroll'))

    expect(root.hasAttribute('data-scroll-hidden')).toBe(false)

    setScroll(600)
    window.dispatchEvent(new Event('scroll'))

    expect(root.hasAttribute('data-scroll-hidden')).toBe(true)

    toggle.hidden = false
    toggle.focus()

    expect(root.hasAttribute('data-scroll-hidden')).toBe(false)

    controllers.pop()?.destroy()

    expect(root.hasAttribute('data-scroll-hidden')).toBe(false)
  })

  it('never hides a header without data-hide-on-scroll', () => {
    const { root } = mount()

    setScroll(400)
    window.dispatchEvent(new Event('scroll'))

    expect(root.hasAttribute('data-scroll-hidden')).toBe(false)
  })

  it('restores the no-script state when destroyed', () => {
    const { root, toggle } = mount()

    setScroll(50)
    window.dispatchEvent(new Event('scroll'))
    toggle.click()
    controllers.pop()?.destroy()

    expect(toggle.hidden).toBe(true)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(root.hasAttribute('data-state')).toBe(false)
    expect(root.hasAttribute('data-collapsible')).toBe(false)
    expect(root.hasAttribute('data-scrolled')).toBe(false)

    toggle.click()

    expect(root.hasAttribute('data-state')).toBe(false)
  })

  it('keeps an existing panel id and still tracks scroll without a toggle', () => {
    document.body.innerHTML =
      '<header data-ui-site-header><div data-slot="site-header-panel" id="custom"></div></header>'

    const root = document.querySelector<HTMLElement>('[data-ui-site-header]')

    if (!root) throw new Error('Expected header')

    const controller = createLumenSiteHeaderController(root)

    controllers.push(controller)
    controller.open()

    expect(controller.isOpen).toBe(false)
    expect(root.hasAttribute('data-collapsible')).toBe(false)

    setScroll(100)
    window.dispatchEvent(new Event('scroll'))

    expect(root.hasAttribute('data-scrolled')).toBe(true)
  })
})

describe('resolveLumenSiteHeaderCollapse', () => {
  it('reads only sheet as the sheet mode', () => {
    expect(resolveLumenSiteHeaderCollapse('sheet')).toBe('sheet')
    expect(resolveLumenSiteHeaderCollapse('panel')).toBe('panel')
    expect(resolveLumenSiteHeaderCollapse('Sheet')).toBe('panel')
    expect(resolveLumenSiteHeaderCollapse('')).toBe('panel')
    expect(resolveLumenSiteHeaderCollapse(null)).toBe('panel')
    expect(resolveLumenSiteHeaderCollapse(undefined)).toBe('panel')
  })
})

describe('createLumenSiteHeaderController with collapse="sheet"', () => {
  // jsdom never matches :popover-open, so its UA rule `[popover]:not(:popover-open)` hides the panel
  // and focus() skips everything inside it. These rules stand in for Lumen's sheet CSS: the fake
  // popover marks the panel open, and data-test-layout="wide" is the header at 40rem or wider, where
  // the panel shows inline and the toggle and close button hide.
  const sheetMarkup = `
<style>
  [data-slot="site-header-panel"][data-test-popover-open],
  [data-test-layout="wide"] [data-slot="site-header-panel"] { display: block; }
  [data-test-layout="wide"] [data-ui-site-header-toggle],
  [data-test-layout="wide"] [data-slot="site-header-close"] { display: none; }
</style>
<button type="button" id="outside">Search</button>
<header class="ui-site-header ui-site-header--sheet" data-ui-site-header data-collapse="sheet">
  <div data-slot="site-header-inner">
    <div data-slot="site-header-brand"><a href="/">Acme</a></div>
    <button type="button" data-ui-site-header-toggle aria-controls="sheet-panel" popovertarget="sheet-panel">Menu</button>
    <div data-slot="site-header-panel" id="sheet-panel" popover="auto">
      <button type="button" data-slot="site-header-close" popovertarget="sheet-panel" popovertargetaction="hide">Close menu</button>
      <nav aria-label="Main" data-slot="site-header-nav"><a href="/docs" id="docs">Docs</a><span>Note</span></nav>
      <div data-slot="site-header-actions"><button type="button" id="theme">Theme</button></div>
    </div>
  </div>
</header>`

  const openPopovers = new WeakSet<Element>()

  const installPopover = (): void => {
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

        // The popover focusing steps move focus to an autofocus control before `toggle` fires.
        this.querySelector<HTMLElement>('[autofocus]')?.focus()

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
    Reflect.deleteProperty(HTMLElement.prototype, 'matches')

    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
  }

  const element = (selector: string): HTMLElement => {
    const found = document.querySelector<HTMLElement>(selector)

    if (!found) throw new Error(`Missing ${selector}`)

    return found
  }

  const widen = (root: HTMLElement): void => {
    root.dataset.testLayout = 'wide'
  }

  const mountSheet = (): {
    close: HTMLElement
    controller: LumenSiteHeaderController
    panel: HTMLElement
    root: HTMLElement
    toggle: HTMLElement
  } => {
    document.body.innerHTML = sheetMarkup

    const root = element('[data-ui-site-header]')
    const controller = createLumenSiteHeaderController(root)

    controllers.push(controller)

    return {
      close: element('[data-slot="site-header-close"]'),
      controller,
      panel: element('[data-slot="site-header-panel"]'),
      root,
      toggle: element('[data-ui-site-header-toggle]')
    }
  }

  beforeEach(() => {
    installPopover()
  })

  afterEach(() => {
    removePopover()
  })

  it('mirrors the popover state without the inline panel hooks', () => {
    const { panel, root, toggle } = mountSheet()

    expect(toggle.hidden).toBe(false)
    expect(toggle.getAttribute('aria-controls')).toBe('sheet-panel')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(root.dataset.state).toBe('closed')
    expect(root.hasAttribute('data-collapsible')).toBe(false)

    panel.showPopover()

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(root.dataset.state).toBe('open')

    panel.hidePopover()

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(root.dataset.state).toBe('closed')
  })

  it('focuses the invoker before the native popover saves its return target', () => {
    const { root, toggle } = mountSheet()

    element('#outside').focus()
    toggle.click()

    expect(document.activeElement).toBe(toggle)
    expect(root.dataset.state).toBe('closed')
  })

  it('opens, closes, and toggles from the controller', () => {
    const { controller, root } = mountSheet()

    controller.open()

    expect(controller.isOpen).toBe(true)
    expect(root.dataset.state).toBe('open')

    controller.toggle()

    expect(controller.isOpen).toBe(false)

    controller.toggle()

    expect(controller.isOpen).toBe(true)

    controller.close()

    expect(root.dataset.state).toBe('closed')
  })

  it('moves focus to the close button when the sheet opens', () => {
    const { close, panel, toggle } = mountSheet()

    toggle.focus()
    panel.showPopover()

    expect(document.activeElement).toBe(close)
  })

  it('keeps focus in the open sheet through a press without intercepting inline navigation', () => {
    const { close, panel } = mountSheet()
    const docs = element('#docs')
    const press = (target: HTMLElement, button = 0) =>
      target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button, cancelable: true }))

    panel.showPopover()
    expect(press(docs, 2)).toBe(true)
    expect(document.activeElement).toBe(close)
    expect(press(docs)).toBe(false)
    expect(document.activeElement).toBe(docs)
    expect(press(close)).toBe(false)
    expect(document.activeElement).toBe(close)
    panel.hidePopover()
    expect(press(docs)).toBe(true)
  })

  it('keeps focus inside when the sheet opens with focus already in it', () => {
    const { panel, toggle } = mountSheet()
    const docs = element('#docs')

    // A closed sheet's links can't take focus; an autofocus control takes it while the sheet opens.
    docs.setAttribute('autofocus', '')
    docs.focus()

    expect(document.activeElement).not.toBe(docs)

    toggle.focus()
    panel.showPopover()

    expect(document.activeElement).toBe(docs)
  })

  it('returns focus to the toggle when Escape or the close button hides the sheet', () => {
    const { close, panel, toggle } = mountSheet()

    toggle.focus()
    panel.showPopover()
    // Escape and the close button hide the popover natively while focus is inside it.
    panel.hidePopover()

    expect(document.activeElement).toBe(toggle)

    panel.showPopover()

    expect(document.activeElement).toBe(close)

    // Safari can leave focus on the page body instead of the element that opened the sheet.
    close.blur()
    panel.hidePopover()

    expect(document.activeElement).toBe(toggle)
  })

  it('restores focus on request from the controller', () => {
    const { controller, toggle } = mountSheet()

    controller.open()
    controller.close({ restoreFocus: true })

    expect(document.activeElement).toBe(toggle)
  })

  it('closes after a plain link activation without moving focus, and keeps modified clicks open', () => {
    const { panel, root } = mountSheet()
    const docs = element('#docs')

    // A client router cancels the click on the link itself; the sheet must still close.
    docs.addEventListener('click', event => {
      event.preventDefault()
    })

    panel.showPopover()
    docs.focus()

    docs.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }))

    expect(root.dataset.state).toBe('open')

    element('nav span').dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(root.dataset.state).toBe('open')

    docs.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(root.dataset.state).toBe('closed')
    expect(document.activeElement).toBe(docs)
  })

  it('closes when focus moves outside the sheet but not within it or to nowhere', () => {
    const { panel, root } = mountSheet()
    const docs = element('#docs')

    panel.showPopover()

    docs.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: element('#theme') }))

    expect(root.dataset.state).toBe('open')

    docs.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))

    expect(root.dataset.state).toBe('open')

    docs.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: element('#outside') }))

    expect(root.dataset.state).toBe('closed')
  })

  it('closes when the header widens and moves focus from the hidden close button to the first link', () => {
    const { close, panel, root } = mountSheet()

    panel.showPopover()
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('open')
    expect(document.activeElement).toBe(close)

    widen(root)
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('closed')
    expect(document.activeElement).toBe(element('#docs'))
  })

  it('moves focus to the first link when the browser already dropped it from the hidden close button', () => {
    const { close, panel, root } = mountSheet()

    panel.showPopover()
    close.blur()

    expect(document.activeElement).toBe(document.body)

    widen(root)
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('closed')
    expect(document.activeElement).toBe(element('#docs'))
  })

  it('moves focus from the toggle to the first link when the header widens before the open toggle event', () => {
    const { panel, root, toggle } = mountSheet()

    toggle.focus()
    // The browser queues `toggle`, so the sheet can be open while focus is still on its toggle.
    openPopovers.add(panel)
    panel.setAttribute('data-test-popover-open', '')

    widen(root)
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('closed')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(element('#docs'))
  })

  it('does not open while the header is wide enough to show the navigation inline', () => {
    const { controller, root } = mountSheet()

    widen(root)
    controller.open()

    expect(controller.isOpen).toBe(false)
    expect(root.dataset.state).toBe('closed')
  })

  it('restores the no-script sheet markup when destroyed', () => {
    const { panel, root, toggle } = mountSheet()
    const docs = element('#docs')

    setScroll(50)
    window.dispatchEvent(new Event('scroll'))
    controllers.pop()?.destroy()

    expect(toggle.hidden).toBe(false)
    expect(toggle.hasAttribute('aria-expanded')).toBe(false)
    expect(toggle.getAttribute('popovertarget')).toBe('sheet-panel')
    expect(panel.getAttribute('popover')).toBe('auto')
    expect(root.hasAttribute('data-state')).toBe(false)
    expect(root.hasAttribute('data-scrolled')).toBe(false)

    panel.showPopover()
    docs.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
    docs.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(panel.matches(':popover-open')).toBe(true)
    expect(root.hasAttribute('data-state')).toBe(false)
  })

  it('keeps the navigation inline without popover support', () => {
    removePopover()

    const { controller, root, toggle } = mountSheet()

    controller.open()

    expect(controller.isOpen).toBe(false)
    expect(root.hasAttribute('data-state')).toBe(false)
    expect(root.hasAttribute('data-collapsible')).toBe(false)
    expect(toggle.hasAttribute('aria-expanded')).toBe(false)
  })
})

test('matches local pathnames in safe submenus without matching an external origin', () => {
  const children = [
    { label: 'Guide', href: '/docs/?q=x' },
    { label: 'External', href: 'https://example.org/docs/' },
    { label: 'Unsafe', href: 'javascript:bad' }
  ]

  expect(resolveLumenSiteHeaderItems([{ label: 'Learn', children }], '/docs#intro')).toEqual([
    {
      children: [
        { ...children[0], current: true },
        { ...children[1], current: false }
      ],
      label: 'Learn'
    }
  ])
  expect(resolveLumenSiteHeaderItems([{ label: 'Empty', children: [] }], '/'.repeat(100_000))).toEqual([])
})

test('publishes the current height and restores the original offset on teardown', () => {
  const style = document.body.style
  const key = '--ui-site-header-offset'

  style.setProperty(key, '2rem')
  const { root } = mount()

  Object.defineProperty(root, 'offsetHeight', { value: 72 })
  window.dispatchEvent(new Event('resize'))
  expect(style.getPropertyValue(key)).toBe('72px')
  controllers.pop()?.destroy()
  expect(style.getPropertyValue(key)).toBe('2rem')
  style.removeProperty(key)
})

test('closes a submenu before its panel on Escape and clears both on navigation', () => {
  const { panel, toggle } = mount()
  const menu = document.createElement('details')
  const summary = document.createElement('summary')
  const link = document.createElement('a')

  menu.dataset.slot = 'site-header-submenu'
  link.href = '#docs'
  menu.append(summary, link)
  panel.append(menu)
  toggle.click()
  menu.open = true
  link.focus()
  expect(pressEscape(link).defaultPrevented).toBe(true)
  expect(menu.open).toBe(false)
  expect(document.activeElement).toBe(summary)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  menu.open = true
  document.dispatchEvent(new Event('astro:before-swap'))
  expect(menu.open).toBe(false)
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
})
