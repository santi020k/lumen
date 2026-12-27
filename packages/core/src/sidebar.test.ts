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

  describe('focus across viewport changes', () => {
    const sheet = (id: string, label: string): string => `
<header>
  <button type="button" class="dismiss" popovertarget="${id}" popovertargetaction="hide">Close</button>
  <button type="button" class="toggle" popovertarget="${id}">${label}</button>
</header>
<aside class="ui-sidebar ui-sidebar--sheet" aria-label="${label}" data-collapse="sheet" data-ui-sidebar popover="auto">
  <button type="button" class="close" popovertarget="${id}" popovertargetaction="hide">Close menu</button>
  <a href="#inbox" class="link">Inbox</a>
</aside>`

    // IDs are set after parsing so quotes, selector syntax and length reach the controller unescaped.
    const mountSheets = (ids: string[]): HTMLElement[] => {
      document.body.innerHTML = `<button type="button" id="outside">Search</button>${ids
        .map((_, index) => `<section data-index="${index}">${sheet(`placeholder-${index}`, `Menu ${index}`)}</section>`)
        .join('')}`

      return ids.map((id, index) => {
        const section = element(`section[data-index="${index}"]`)

        for (const trigger of Array.from(section.querySelectorAll('[popovertarget]'))) {
          trigger.setAttribute('popovertarget', id)
        }

        const root = section.querySelector<HTMLElement>('aside')

        if (!root) throw new Error('Missing sidebar fixture')

        root.id = id

        controllers.push(createLumenSidebarController(root))

        return root
      })
    }

    const within = (root: HTMLElement, selector: string): HTMLElement => {
      const found = root.closest('section')?.querySelector<HTMLElement>(selector)

      if (!found) throw new Error(`Missing ${selector}`)

      return found
    }

    // Browsers return focus to the invoker when a popover that holds focus hides.
    const returnFocusOnHide = (root: HTMLElement, invoker: HTMLElement): void => {
      root.addEventListener('toggle', () => {
        if (!root.matches(':popover-open') && root.contains(document.activeElement)) invoker.focus()
      })
    }

    it('moves focus from a hidden in-flow link to the external toggle and keeps the sheet closed', () => {
      media.matches = false

      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      within(root, '.link').focus()

      media.set(true)

      expect(document.activeElement).toBe(within(root, '.toggle'))

      expect(root.dataset.state).toBe('closed')

      expect(root.matches(':popover-open')).toBe(false)
    })

    it('follows focus that the browser dropped just before the query change', () => {
      media.matches = false

      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      const link = within(root, '.link')

      link.focus()

      // The query already matches when the hidden link loses focus; its change event follows.
      media.matches = true

      link.blur()

      expect(document.activeElement).toBe(document.body)

      media.set(true)

      expect(document.activeElement).toBe(within(root, '.toggle'))

      expect(root.dataset.state).toBe('closed')
    })

    it('keeps outside focus acquired before the media query change arrives', () => {
      media.matches = false
      const [root] = mountSheets(['app-nav'])
      if (!root) throw new Error('Missing sidebar')

      const link = within(root, '.link')
      link.focus()
      media.matches = true
      link.blur()
      element('#outside').focus()
      media.set(true)

      expect(document.activeElement).toBe(element('#outside'))
    })

    it('consumes a pending blur at the next change', () => {
      media.matches = false

      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      const link = within(root, '.link')

      link.focus()

      media.matches = true

      link.blur()

      media.set(false)

      media.set(true)

      expect(document.activeElement).toBe(document.body)
    })

    it('does not steal focus after an explicit blur while wide', () => {
      media.matches = false

      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      const link = within(root, '.link')

      link.focus()

      link.blur()

      media.set(true)

      expect(document.activeElement).toBe(document.body)

      expect(root.dataset.state).toBe('closed')
    })

    it('does not steal focus held outside', () => {
      media.matches = false

      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      const outside = element('#outside')

      outside.focus()

      media.set(true)

      expect(document.activeElement).toBe(outside)

      media.set(false)

      expect(document.activeElement).toBe(outside)

      const link = within(root, '.link')

      link.focus()

      outside.focus()

      media.set(false)

      media.set(true)

      expect(document.activeElement).toBe(outside)
    })

    it('matches long and special IDs without a selector and skips close-only triggers', () => {
      media.matches = false

      const id = `nav:"x"[y]\\#${'é'.repeat(4096)} 'z'`
      const [root] = mountSheets([id])

      if (!root) throw new Error('Missing sidebar')

      within(root, '.link').focus()

      expect(() => {
        media.set(true)
      }).not.toThrow()

      expect(document.activeElement).toBe(within(root, '.toggle'))
    })

    it('keeps multiple instances apart', () => {
      media.matches = false

      const [first, second] = mountSheets(['first-nav', 'second-nav'])

      if (!first || !second) throw new Error('Missing sidebars')

      within(second, '.link').focus()

      media.set(true)

      expect(document.activeElement).toBe(within(second, '.toggle'))

      media.set(false)

      within(first, '.link').focus()

      media.set(true)

      expect(document.activeElement).toBe(within(first, '.toggle'))

      expect(first.dataset.state).toBe('closed')

      expect(second.dataset.state).toBe('closed')
    })

    it('ignores disconnected sidebars and toggles', () => {
      media.matches = false

      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      const link = within(root, '.link')
      const toggle = within(root, '.toggle')

      link.focus()

      toggle.remove()

      expect(() => {
        media.set(true)
      }).not.toThrow()

      expect(document.activeElement).toBe(link)

      media.set(false)

      within(root, 'header').append(toggle)

      link.focus()

      root.remove()

      expect(() => {
        media.set(true)
      }).not.toThrow()

      expect(document.activeElement).not.toBe(toggle)
    })

    it('keeps the active link when an open sheet widens into the page flow', () => {
      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      const link = within(root, '.link')

      returnFocusOnHide(root, within(root, '.toggle'))

      root.showPopover()

      link.focus()

      media.set(false)

      expect(root.dataset.state).toBe('closed')

      expect(document.activeElement).toBe(link)
    })

    it('stops managing focus after destroy', () => {
      media.matches = false

      const [root] = mountSheets(['app-nav'])

      if (!root) throw new Error('Missing sidebar')

      for (const controller of controllers.splice(0)) controller.destroy()

      const link = within(root, '.link')

      link.focus()

      media.set(true)

      expect(document.activeElement).toBe(link)
    })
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
