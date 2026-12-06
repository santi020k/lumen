// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import {
  createLumenSidebarController,
  type LumenSidebarController,
  lumenSidebarCollapseQuery,
  resolveLumenSidebarCollapse,
  resolveLumenSidebarTriggerAction,
  resolveLumenSidebarTriggerLabel
} from './sidebar.js'

const markup = `
<button type="button" id="outside">Search</button>
<aside class="ui-sidebar ui-sidebar--sheet" id="app-nav" aria-label="App" data-collapse="sheet" data-ui-sidebar popover="auto">
  <nav aria-label="Workspace">
    <a href="#inbox" id="inbox">Inbox</a>
    <button type="button" id="inside">New project</button>
  </nav>
</aside>`

const openPopovers = new WeakSet<Element>()

class FakeMediaQueryList extends EventTarget {
  constructor(
    readonly media: string,
    public matches: boolean
  ) {
    super()
  }

  set(matches: boolean): void {
    this.matches = matches

    this.dispatchEvent(new Event('change'))
  }
}

let media: FakeMediaQueryList
const controllers: LumenSidebarController[] = []

const dispatchToggle = (element: HTMLElement): void => {
  element.dispatchEvent(new Event('toggle'))
}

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

      dispatchToggle(this)
    }
  })

  Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
    configurable: true,
    value: function hidePopover(this: HTMLElement): void {
      if (!openPopovers.delete(this)) return

      dispatchToggle(this)
    }
  })
}

const removePopover = (): void => {
  Reflect.deleteProperty(HTMLElement.prototype, 'matches')

  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
}

const mount = (): HTMLElement => {
  document.body.innerHTML = markup

  const root = document.querySelector<HTMLElement>('#app-nav')

  if (!root) throw new Error('Missing sidebar fixture')

  const controller = createLumenSidebarController(root)

  controllers.push(controller)

  return root
}

const element = (selector: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(selector)

  if (!found) throw new Error(`Missing ${selector}`)

  return found
}

beforeEach(() => {
  installPopover()

  media = new FakeMediaQueryList(lumenSidebarCollapseQuery, true)

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => {
      if (query !== lumenSidebarCollapseQuery) throw new Error(`Unexpected query ${query}`)

      return media
    }
  })
})

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy()

  Reflect.deleteProperty(window, 'matchMedia')

  removePopover()

  document.body.innerHTML = ''
})

describe('resolveLumenSidebarCollapse', () => {
  it('adds the popover contract only for sheet collapse', () => {
    expect(resolveLumenSidebarCollapse('sheet')).toEqual({
      'data-collapse': 'sheet',
      'data-ui-sidebar': '',
      popover: 'auto'
    })

    expect(resolveLumenSidebarCollapse('none')).toEqual({})

    expect(resolveLumenSidebarCollapse(undefined)).toEqual({})
  })
})

describe('SidebarTrigger resolvers', () => {
  it('maps actions to native popover target actions', () => {
    expect(resolveLumenSidebarTriggerAction(undefined)).toBe('toggle')

    expect(resolveLumenSidebarTriggerAction('toggle')).toBe('toggle')

    expect(resolveLumenSidebarTriggerAction('close')).toBe('hide')
  })

  it('falls back to an action-specific accessible name', () => {
    expect(resolveLumenSidebarTriggerLabel(undefined, undefined)).toBe('Menu')

    expect(resolveLumenSidebarTriggerLabel('close', null)).toBe('Close menu')

    expect(resolveLumenSidebarTriggerLabel('toggle', '   ')).toBe('Menu')

    expect(resolveLumenSidebarTriggerLabel('close', ' Hide navigation ')).toBe('Hide navigation')
  })
})

describe('createLumenSidebarController', () => {
  it('mirrors the popover state on the root', () => {
    const root = mount()

    expect(root.dataset.state).toBe('closed')

    root.showPopover()

    expect(root.dataset.state).toBe('open')

    root.hidePopover()

    expect(root.dataset.state).toBe('closed')
  })

  it('opens and closes only while the viewport collapses the sidebar', () => {
    const root = mount()
    const controller = controllers[0]

    controller?.open()

    expect(controller?.isOpen).toBe(true)

    controller?.close()

    expect(controller?.isOpen).toBe(false)

    media.matches = false

    controller?.open()

    expect(controller?.isOpen).toBe(false)

    expect(root.dataset.state).toBe('closed')
  })

  it('closes after a plain link activation and keeps modified clicks open', () => {
    const root = mount()
    const link = element('#inbox')

    // A client router cancels the click on the link itself; the sheet must still close.
    link.addEventListener('click', event => {
      event.preventDefault()
    })

    root.showPopover()

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }))

    expect(root.dataset.state).toBe('open')

    element('#inside').dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(root.dataset.state).toBe('open')

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(root.dataset.state).toBe('closed')
  })

  it('closes when focus moves outside but not within or to nowhere', () => {
    const root = mount()
    const inbox = element('#inbox')

    root.showPopover()

    inbox.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: element('#inside') }))

    expect(root.dataset.state).toBe('open')

    inbox.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))

    expect(root.dataset.state).toBe('open')

    inbox.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: element('#outside') }))

    expect(root.dataset.state).toBe('closed')
  })

  it('closes when the viewport grows past the collapse query', () => {
    const root = mount()

    root.showPopover()

    media.set(true)

    expect(root.dataset.state).toBe('open')

    media.set(false)

    expect(root.dataset.state).toBe('closed')
  })

  it('stops listening and clears its hook after destroy', () => {
    const root = mount()

    controllers.splice(0).forEach(controller => {
      controller.destroy()
    })

    expect(root.dataset.state).toBeUndefined()

    root.showPopover()

    element('#inbox').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(root.matches(':popover-open')).toBe(true)
  })

  it('leaves a sidebar without popover support in the page flow', () => {
    removePopover()

    const root = mount()
    const controller = controllers[0]

    controller?.open()

    expect(controller?.isOpen).toBe(false)

    expect(root.dataset.state).toBeUndefined()
  })

  it('ignores a sidebar that does not collapse', () => {
    document.body.innerHTML = '<aside class="ui-sidebar" id="plain"><a href="/a">A</a></aside>'

    const root = element('#plain')
    const controller = createLumenSidebarController(root)

    controllers.push(controller)

    controller.open()

    expect(controller.isOpen).toBe(false)

    expect(root.dataset.state).toBeUndefined()
  })
})
