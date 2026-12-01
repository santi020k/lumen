// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest'

import {
  createLumenSiteHeaderController,
  isLumenSiteHeaderScrolled,
  type LumenSiteHeaderController,
  lumenSiteHeaderScrollThreshold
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

const mount = (): { root: HTMLElement, toggle: HTMLButtonElement, panel: HTMLElement } => {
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
  test('reports scrolled only past the threshold', () => {
    expect(isLumenSiteHeaderScrolled(0)).toBe(false)
    expect(isLumenSiteHeaderScrolled(lumenSiteHeaderScrollThreshold)).toBe(false)
    expect(isLumenSiteHeaderScrolled(lumenSiteHeaderScrollThreshold + 1)).toBe(true)
    expect(isLumenSiteHeaderScrolled(Number.NaN)).toBe(false)
    expect(isLumenSiteHeaderScrolled(30, 40)).toBe(false)
  })
})

describe('createLumenSiteHeaderController', () => {
  test('reveals the toggle and wires it to a generated panel id', () => {
    const { panel, root, toggle } = mount()

    expect(toggle.hidden).toBe(false)
    expect(panel.id).toMatch(/^ui-site-header-panel-\d+$/u)
    expect(toggle.getAttribute('aria-controls')).toBe(panel.id)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(root.dataset.collapsible).toBe('true')
    expect(root.dataset.state).toBe('closed')
  })

  test('opens and closes from the toggle', () => {
    const { root, toggle } = mount()

    toggle.click()

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(root.dataset.state).toBe('open')

    toggle.click()

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(root.dataset.state).toBe('closed')
  })

  test('closes on Escape and returns focus to the toggle', () => {
    const { root, toggle } = mount()
    const action = root.querySelector<HTMLButtonElement>('[data-slot="site-header-actions"] button')

    toggle.click()
    action?.focus()

    const event = pressEscape(action ?? root)

    expect(event.defaultPrevented).toBe(true)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
  })

  test('ignores Escape while closed so other handlers keep it', () => {
    const { toggle } = mount()

    expect(pressEscape(toggle).defaultPrevented).toBe(false)
  })

  test('closes when a link inside the panel is activated, but not for other content', () => {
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

  test('closes when the header becomes wide enough to hide the toggle', () => {
    const { root, toggle } = mount()

    toggle.click()
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('open')

    toggle.style.display = 'none'
    window.dispatchEvent(new Event('resize'))

    expect(root.dataset.state).toBe('closed')
  })

  test('sets data-scrolled once the page scrolls past the threshold', () => {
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

  test('restores the no-script state when destroyed', () => {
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

  test('keeps an existing panel id and still tracks scroll without a toggle', () => {
    document.body.innerHTML = '<header data-ui-site-header><div data-slot="site-header-panel" id="custom"></div></header>'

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
