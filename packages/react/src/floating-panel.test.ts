// @vitest-environment jsdom
import { act, createElement, createRef, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  type DropdownMenuProps,
  DropdownMenuTrigger,
  Popover,
  PopoverPanel,
  PopoverTrigger
} from './components.js'

let container: HTMLDivElement
let root: Root
let triggerBounds: DOMRect
let popoverStyles: HTMLStyleElement
const nativeShow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover')
const nativeHide = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidePopover')
const nativeViewport = Object.getOwnPropertyDescriptor(window, 'visualViewport')
let viewport: EventTarget & { width: number; height: number; offsetLeft: number; offsetTop: number }

const run = async (action: () => void) => {
  await act(async () => {
    await Promise.resolve()
    action()
  })
}
const menu = (props: DropdownMenuProps = {}, onSelect?: () => void) =>
  createElement(
    DropdownMenu,
    props,
    createElement(DropdownMenuTrigger, { id: 'trigger' }, 'Actions'),
    createElement(
      DropdownMenuContent,
      { id: 'panel', 'aria-label': 'Record actions' },
      createElement(DropdownMenuItem, { onClick: onSelect }, 'Edit')
    )
  )
const element = (selector: string): HTMLElement => {
  const value = container.querySelector(selector)

  if (!(value instanceof HTMLElement)) throw new Error(`Missing ${selector}`)

  return value
}
const render = (props: DropdownMenuProps = {}) =>
  run(() => {
    root.render(menu(props))
  })
const click = (selector: string) =>
  run(() => {
    element(selector).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })

beforeEach(() => {
  // jsdom has popover UA styles but no top-layer API; model the mock's visible state.
  popoverStyles = document.createElement('style')
  popoverStyles.textContent = '[popover][data-native-open="true"] { display: block !important; }'
  document.head.append(popoverStyles)
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  viewport = Object.assign(new EventTarget(), { width: 400, height: 300, offsetLeft: 0, offsetTop: 0 })
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport })
  Object.defineProperty(HTMLElement.prototype, 'showPopover', {
    configurable: true,
    value: function (this: HTMLElement) {
      this.dataset.nativeOpen = 'true'
    }
  })
  Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
    configurable: true,
    value: function (this: HTMLElement) {
      delete this.dataset.nativeOpen
    }
  })
  const nativeMatches = (element: HTMLElement, selector: string) => Element.prototype.matches.call(element, selector)

  vi.spyOn(HTMLElement.prototype, 'matches').mockImplementation(function (this: HTMLElement, selector: string) {
    return selector === ':popover-open' ? this.dataset.nativeOpen === 'true' : nativeMatches(this, selector)
  })
  triggerBounds = new DOMRect(340, 250, 40, 30)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.id === 'trigger' ? triggerBounds : new DOMRect(0, 0, 160, 120)
  })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  popoverStyles.remove()
  for (const [key, descriptor] of [
    ['showPopover', nativeShow],
    ['hidePopover', nativeHide]
  ] as const) {
    if (descriptor) Object.defineProperty(HTMLElement.prototype, key, descriptor)
    else Reflect.deleteProperty(HTMLElement.prototype, key)
  }
  if (nativeViewport) Object.defineProperty(window, 'visualViewport', nativeViewport)
  else Reflect.deleteProperty(window, 'visualViewport')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test.each([
  '<div inert><button>Unavailable</button></div>',
  '<fieldset disabled><button tabindex="0">Unavailable</button></fieldset>',
  '<div hidden><button>Unavailable</button></div>',
  '<div style="visibility: hidden"><button>Unavailable</button></div>',
  '<button disabled tabindex="0">Unavailable</button>'
])('menu navigation skips unavailable controls: %s', async markup => {
  await render({ defaultOpen: true })
  const panel = element('#panel')
  panel.insertAdjacentHTML('afterbegin', markup)
  const unavailable = element('#panel button')
  const focus = vi.spyOn(unavailable, 'focus')
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(container)
  const available = element('[role="menuitem"]')
  await run(() => {
    available.focus()
    available.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Home' }))
  })
  expect(focus).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(available)
})

test('opens above a clipped trigger, clamps to the viewport, and restores focus and styles', async () => {
  await render()
  await click('#trigger')
  const panel = element('#panel')

  expect(panel.getAttribute('popover')).toBe('manual')
  expect(panel.dataset.nativeOpen).toBe('true')
  expect(panel.dataset.placement).toBe('top-start')
  expect(panel.style.left).toBe('232px')
  expect(panel.style.top).toBe('124px')
  expect(document.activeElement).toBe(element('[role="menuitem"]'))
  await click('[role="menuitem"]')
  expect(panel.hidden).toBe(true)
  expect(panel.hasAttribute('popover')).toBe(false)
  expect(panel.style.position).toBe('')
  expect(document.activeElement).toBe(element('#trigger'))
})

test('pointer-opened popovers keep keyboard dismissal on their trigger', async () => {
  await run(() => {
    root.render(
      createElement(
        'div',
        {},
        createElement('button', { type: 'button', id: 'previous' }, 'Previous control'),
        createElement(
          Popover,
          {},
          createElement(PopoverTrigger, { id: 'trigger' }, 'Actions'),
          createElement(PopoverPanel, { id: 'panel' }, createElement('button', { type: 'button' }, 'Choose record'))
        )
      )
    )
  })
  await run(() => {
    element('#previous').focus()
  })
  // A dispatched click does not move focus, matching Safari's pointer behavior.
  await click('#trigger')
  expect(element('#panel').hidden).toBe(false)
  expect(document.activeElement).toBe(element('#trigger'))
  await run(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })
    )
  })
  expect(element('#panel').hidden).toBe(true)
  expect(document.activeElement).toBe(element('#trigger'))
})

test('tracks visual viewport movement, trigger resizing, and logical RTL alignment', async () => {
  triggerBounds = new DOMRect(200, 80, 40, 30)
  await render({ defaultOpen: true, placement: 'bottom-start', dir: 'rtl' })
  // jsdom does not resolve inherited direction, so supply the browser's computed result.
  vi.spyOn(window, 'getComputedStyle').mockReturnValue(
    Object.assign(document.createElement('div').style, { direction: 'rtl' })
  )
  viewport.dispatchEvent(new Event('resize'))
  expect(element('#panel').style.left).toBe('80px')
  expect(element('#panel').style.top).toBe('116px')
  viewport.offsetLeft = 100
  viewport.offsetTop = 20
  viewport.width = 200
  viewport.dispatchEvent(new Event('scroll'))
  expect(element('#panel').style.left).toBe('108px')
  triggerBounds = new DOMRect(160, 40, 40, 30)
  window.dispatchEvent(new Event('resize'))
  expect(element('#panel').style.top).toBe('76px')
})

test('closes on outside focus without stealing it and preserves focus handed to a dialog', async () => {
  const destination = document.createElement('button')

  document.body.append(destination)
  try {
    await render({ defaultOpen: true })
    await run(() => {
      destination.focus()
    })
    expect(element('#panel').hidden).toBe(true)
    expect(document.activeElement).toBe(destination)
    await run(() => {
      root.render(
        menu({ open: true }, () => {
          destination.focus()
        })
      )
    })
    await click('[role="menuitem"]')
    await render({ open: false })
    expect(document.activeElement).toBe(destination)
  } finally {
    destination.remove()
  }
})

test('works without the Popover API and allows specialized placement to opt out', async () => {
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
  await render({ defaultOpen: true })
  expect(element('#panel').style.position).toBe('fixed')
  expect(element('#panel').hasAttribute('popover')).toBe(false)
  await render({ defaultOpen: true, positioning: 'none' })
  expect(element('#panel').style.position).toBe('')
})

test('StrictMode and controlled dismissal retain application ownership', async () => {
  const changes = vi.fn()

  await run(() => {
    root.render(createElement(StrictMode, {}, menu({ open: true, onOpenChange: changes })))
  })
  await click('[role="menuitem"]')
  expect(changes).toHaveBeenCalledExactlyOnceWith(false)
  expect(element('#panel').hidden).toBe(false)
  expect(element('#panel').dataset.nativeOpen).toBe('true')
})

test.each(['anchored', 'none'] as const)(
  'pointer-opened popovers retain a keyboard dismissal path with %s positioning',
  async positioning => {
    await run(() => {
      root.render(
        createElement(
          Popover,
          { positioning },
          createElement(PopoverTrigger, { id: 'trigger' }, 'Actions'),
          createElement(
            PopoverPanel,
            { id: 'panel', role: 'region', 'aria-label': 'Record actions' },
            createElement('button', { type: 'button' }, 'Edit')
          )
        )
      )
    })
    expect(document.activeElement).not.toBe(element('#trigger'))
    // A synthetic pointer click, like a Safari button click, does not focus the trigger for us.
    await click('#trigger')
    expect(element('#panel').hidden).toBe(false)
    expect(document.activeElement).toBe(element('#trigger'))
    await run(() => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      )
    })
    expect(element('#panel').hidden).toBe(true)
    expect(document.activeElement).toBe(element('#trigger'))
  }
)

test('a canceled popover click preserves focus and closed state', async () => {
  await run(() => {
    root.render(
      createElement(
        Popover,
        {},
        createElement('input', { id: 'editor', 'aria-label': 'Edit record' }),
        createElement(
          PopoverTrigger,
          {
            id: 'trigger',
            onClick: event => {
              event.preventDefault()
            }
          },
          'Actions'
        ),
        createElement(PopoverPanel, { id: 'panel' }, 'Record actions')
      )
    )
  })
  element('#editor').focus()
  await click('#trigger')
  expect(element('#panel').hidden).toBe(true)
  expect(document.activeElement).toBe(element('#editor'))
})

test('iframe menus dismiss on outside focus and restore owned focus on close', async () => {
  const iframe = document.createElement('iframe')

  document.body.append(iframe)
  const owner = iframe.contentDocument

  if (!owner) throw new Error('Missing iframe document')

  const host = owner.createElement('div')
  const outside = owner.createElement('button')

  outside.textContent = 'Outside'
  owner.body.append(host, outside)
  const iframeRoot = createRoot(host)

  try {
    await run(() => {
      iframeRoot.render(menu({ defaultOpen: true }))
    })
    const trigger = host.querySelector<HTMLButtonElement>('#trigger')
    const item = host.querySelector<HTMLButtonElement>('[role="menuitem"]')

    if (!trigger || !item) throw new Error('Missing iframe menu controls')

    expect(owner.activeElement).toBe(item)
    await run(() => {
      outside.focus()
    })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(owner.activeElement).toBe(outside)
    await run(() => {
      trigger.click()
    })
    expect(owner.activeElement).toBe(item)
    await run(() => {
      iframeRoot.render(menu({ open: false }))
    })
    expect(owner.activeElement).toBe(trigger)
  } finally {
    await run(() => {
      iframeRoot.unmount()
    })
    iframe.remove()
  }
})

test('callback-only rerenders preserve the current menu focus and use the newest dismissal handler', async () => {
  const first = vi.fn()
  const latest = vi.fn()
  const show = vi.spyOn(HTMLElement.prototype, 'showPopover')
  const hide = vi.spyOn(HTMLElement.prototype, 'hidePopover')
  const view = (onOpenChange: (open: boolean) => void) =>
    createElement(
      DropdownMenu,
      { open: true, onOpenChange },
      createElement(DropdownMenuTrigger, { id: 'trigger' }, 'Actions'),
      createElement(
        DropdownMenuContent,
        { id: 'panel' },
        createElement(DropdownMenuItem, {}, 'First'),
        createElement(DropdownMenuItem, { id: 'later' }, 'Later')
      )
    )

  await run(() => {
    root.render(view(first))
  })
  await run(() => {
    element('#later').focus()
  })
  await run(() => {
    root.render(view(latest))
  })
  expect(document.activeElement).toBe(element('#later'))
  expect(show).toHaveBeenCalledOnce()
  expect(hide).not.toHaveBeenCalled()
  const outside = document.createElement('button')

  document.body.append(outside)
  await run(() => {
    outside.focus()
  })
  expect(latest).toHaveBeenCalledWith(false)
  expect(first).not.toHaveBeenCalled()
  outside.remove()
})

test('preserves menu focus on callback rerenders and calls the current close callback', async () => {
  const first = vi.fn()
  const current = vi.fn()
  const content = (onOpenChange: (open: boolean) => void) =>
    createElement(
      DropdownMenu,
      { open: true, onOpenChange },
      createElement(DropdownMenuTrigger, { id: 'trigger' }, 'Actions'),
      createElement(
        DropdownMenuContent,
        { id: 'panel', 'aria-label': 'Actions' },
        createElement(DropdownMenuItem, { id: 'first' }, 'First'),
        createElement(DropdownMenuItem, { id: 'second' }, 'Second')
      )
    )

  await run(() => {
    root.render(content(first))
  })
  await run(() => {
    element('#second').focus()
  })
  expect(document.activeElement).toBe(element('#second'))
  await run(() => {
    root.render(content(current))
  })
  expect(document.activeElement).toBe(element('#second'))
  expect(element('#panel').dataset.nativeOpen).toBe('true')
  const outside = document.createElement('button')

  container.append(outside)
  await run(() => {
    outside.focus()
  })
  expect(first).not.toHaveBeenCalled()
  expect(current).toHaveBeenCalledExactlyOnceWith(false)
})

test('PopoverTrigger composes consumer ref without breaking trigger positioning or Escape focus restore', async () => {
  const triggerRef = createRef<HTMLButtonElement>()

  await run(() => {
    root.render(
      createElement(
        'div',
        {},
        createElement('button', { type: 'button', id: 'previous' }, 'Previous'),
        createElement(
          Popover,
          {},
          createElement(PopoverTrigger, { id: 'trigger', ref: triggerRef }, 'Actions'),
          createElement(
            PopoverPanel,
            { id: 'panel' },
            createElement('button', { id: 'panel-btn', type: 'button' }, 'Choose')
          )
        )
      )
    )
  })

  expect(triggerRef.current).toBe(element('#trigger'))

  await run(() => {
    element('#previous').focus()
  })

  await click('#trigger')

  const panel = element('#panel')

  expect(panel.hidden).toBe(false)
  expect(panel.style.position).toBe('fixed')
  expect(panel.style.left).not.toBe('')
  expect(panel.style.top).not.toBe('')
  expect(document.activeElement).toBe(element('#trigger'))

  await run(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })
    )
  })

  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(element('#trigger'))
})
