// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, test as it } from 'vitest'

import { defineLumenSidebar, defineLumenSidebarTrigger } from './sidebar.js'

// jsdom has no Popover API, so a typed fake tracks open popovers and fires their toggle events.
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

      this.dispatchEvent(new Event('toggle'))
    }
  })

  Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
    configurable: true,
    value: function hidePopover(this: HTMLElement): void {
      if (!openPopovers.delete(this)) return

      this.dispatchEvent(new Event('toggle'))
    }
  })
}

const removePopover = (): void => {
  Reflect.deleteProperty(HTMLElement.prototype, 'matches')

  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
}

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

const triggerButton = (trigger: HTMLElement): HTMLButtonElement => {
  const buttons = trigger.querySelectorAll('button')
  const button = buttons[0]

  if (buttons.length !== 1 || !(button instanceof HTMLButtonElement)) throw new Error('Expected one trigger button')

  return button
}

const sheetMarkup = `<lumen-sidebar collapse="sheet" id="app-nav" aria-label="App">
  <nav aria-label="Workspace"><a href="#inbox" id="inbox">Inbox</a></nav>
</lumen-sidebar>`

beforeAll(() => {
  defineLumenSidebar()

  defineLumenSidebarTrigger()
})

beforeEach(() => {
  installPopover()
})

afterEach(() => {
  document.body.replaceChildren()

  removePopover()
})

describe('lumen-sidebar', () => {
  it('keeps the plain rail markup without a sheet collapse', () => {
    for (const attributes of ['', 'collapse="none"']) {
      const sidebar = mount(`<lumen-sidebar id="app-nav" ${attributes}></lumen-sidebar>`)

      expect(sidebar.className).toBe('ui-sidebar')
      expect(sidebar.dataset.slot).toBe('sidebar')
      expect(sidebar.hasAttribute('popover')).toBe(false)
      expect(sidebar.hasAttribute('data-collapse')).toBe(false)
      expect(sidebar.hasAttribute('data-ui-sidebar')).toBe(false)
      expect(sidebar.hasAttribute('data-state')).toBe(false)
    }
  })

  it('exposes a complementary landmark like the aside Astro and React render', () => {
    for (const attributes of ['', 'collapse="sheet"']) {
      const sidebar = mount(`<lumen-sidebar id="app-nav" ${attributes}></lumen-sidebar>`)

      expect(sidebar.getAttribute('role')).toBe('complementary')
    }
  })

  it('keeps an authored role', () => {
    const sidebar = mount('<lumen-sidebar id="app-nav" role="navigation" aria-label="Workspace"></lumen-sidebar>')

    expect(sidebar.getAttribute('role')).toBe('navigation')
  })

  it('leaves an authored popover alone when it does not collapse', () => {
    const sidebar = mount('<lumen-sidebar id="app-nav" popover="manual"></lumen-sidebar>')

    expect(sidebar.getAttribute('popover')).toBe('manual')
    expect(sidebar.hasAttribute('data-state')).toBe(false)
  })

  it('renders the sheet contract with collapse="sheet"', () => {
    const sidebar = mount(sheetMarkup)

    expect(sidebar.className).toBe('ui-sidebar ui-sidebar--sheet')
    expect(sidebar.dataset.slot).toBe('sidebar')
    expect(sidebar.getAttribute('popover')).toBe('auto')
    expect(sidebar.getAttribute('data-collapse')).toBe('sheet')
    expect(sidebar.getAttribute('data-ui-sidebar')).toBe('')
    expect(sidebar.dataset.state).toBe('closed')
  })

  it('orders the sheet class before glass and unstyled classes', () => {
    const sidebar = mount(
      '<lumen-sidebar collapse="sheet" glass="strong" variant="unstyled" id="app-nav"></lumen-sidebar>'
    )

    expect(sidebar.className).toBe(
      'ui-sidebar ui-sidebar--sheet ui-sidebar--glass ui-glass-strong ui-sidebar--unstyled'
    )
  })

  it('follows collapse changes after connection', () => {
    const sidebar = mount('<lumen-sidebar id="app-nav"></lumen-sidebar>')

    sidebar.setAttribute('collapse', 'sheet')

    expect(sidebar.className).toBe('ui-sidebar ui-sidebar--sheet')
    expect(sidebar.getAttribute('popover')).toBe('auto')
    expect(sidebar.getAttribute('data-collapse')).toBe('sheet')
    expect(sidebar.hasAttribute('data-ui-sidebar')).toBe(true)
    expect(sidebar.dataset.state).toBe('closed')

    sidebar.showPopover()

    expect(sidebar.dataset.state).toBe('open')

    sidebar.setAttribute('collapse', 'none')

    expect(sidebar.className).toBe('ui-sidebar')
    expect(sidebar.hasAttribute('popover')).toBe(false)
    expect(sidebar.hasAttribute('data-collapse')).toBe(false)
    expect(sidebar.hasAttribute('data-ui-sidebar')).toBe(false)
    expect(sidebar.hasAttribute('data-state')).toBe(false)

    sidebar.setAttribute('collapse', 'sheet')

    sidebar.removeAttribute('collapse')

    expect(sidebar.className).toBe('ui-sidebar')
    expect(sidebar.hasAttribute('popover')).toBe(false)
  })

  it('runs the sidebar controller only while connected', () => {
    const sidebar = mount(sheetMarkup)

    sidebar.showPopover()

    expect(sidebar.dataset.state).toBe('open')

    // A plain link activation inside closes the sheet only while the controller listens.
    query(sidebar, '#inbox').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(sidebar.dataset.state).toBe('closed')

    sidebar.remove()

    expect(sidebar.hasAttribute('data-state')).toBe(false)
    expect(sidebar.getAttribute('popover')).toBe('auto')

    sidebar.showPopover()

    expect(sidebar.hasAttribute('data-state')).toBe(false)

    sidebar.hidePopover()

    document.body.append(sidebar)

    expect(sidebar.dataset.state).toBe('closed')
  })

  it('stays in the page flow without popover support', () => {
    removePopover()

    const sidebar = mount(sheetMarkup)

    expect(sidebar.getAttribute('popover')).toBe('auto')
    expect(sidebar.hasAttribute('data-state')).toBe(false)
  })
})

describe('lumen-sidebar-trigger', () => {
  it('renders a ghost icon button that toggles its sidebar', () => {
    const trigger = mount('<lumen-sidebar-trigger target="app-nav"></lumen-sidebar-trigger>')
    const button = triggerButton(trigger)

    expect(trigger.hasAttribute('class')).toBe(false)
    expect(button.className).toBe('ui-button ui-button--ghost ui-button--icon ui-sidebar-trigger')
    expect(button.type).toBe('button')
    expect(button.dataset.slot).toBe('sidebar-trigger')
    expect(button.dataset.action).toBe('toggle')
    expect(button.getAttribute('popovertarget')).toBe('app-nav')
    expect(button.getAttribute('popovertargetaction')).toBe('toggle')
    expect(button.getAttribute('aria-controls')).toBe('app-nav')
    expect(button.innerHTML).toBe(
      '<span class="ui-button__content"><span class="ui-sidebar-trigger__icon" aria-hidden="true"></span><span class="ui-sr-only">Menu</span></span>'
    )
  })

  it('hides the sidebar with action="close"', () => {
    const trigger = mount('<lumen-sidebar-trigger target="app-nav" action="close"></lumen-sidebar-trigger>')
    const button = triggerButton(trigger)

    expect(button.dataset.action).toBe('close')
    expect(button.getAttribute('popovertargetaction')).toBe('hide')
    expect(query(button, '.ui-sr-only').textContent).toBe('Close menu')
  })

  it('names the default icon from label and falls back by action', () => {
    const trigger = mount('<lumen-sidebar-trigger target="app-nav" label=" Open navigation "></lumen-sidebar-trigger>')
    const label = query(triggerButton(trigger), '.ui-sr-only')

    expect(label.textContent).toBe('Open navigation')

    trigger.setAttribute('label', '   ')

    expect(label.textContent).toBe('Menu')

    trigger.setAttribute('action', 'close')

    expect(label.textContent).toBe('Close menu')

    trigger.setAttribute('label', 'Hide navigation')

    expect(label.textContent).toBe('Hide navigation')
  })

  it('updates the native button when attributes change', () => {
    const trigger = mount('<lumen-sidebar-trigger target="app-nav"></lumen-sidebar-trigger>')
    const button = triggerButton(trigger)

    trigger.setAttribute('action', 'close')

    expect(button.dataset.action).toBe('close')
    expect(button.getAttribute('popovertargetaction')).toBe('hide')

    trigger.setAttribute('action', 'unknown')

    expect(button.dataset.action).toBe('toggle')
    expect(button.getAttribute('popovertargetaction')).toBe('toggle')

    trigger.setAttribute('target', 'docs-nav')

    expect(button.getAttribute('popovertarget')).toBe('docs-nav')
    expect(button.getAttribute('aria-controls')).toBe('docs-nav')

    trigger.removeAttribute('target')

    expect(button.hasAttribute('popovertarget')).toBe(false)
    expect(button.hasAttribute('aria-controls')).toBe(false)
  })

  it('replaces the default icon and hidden name with authored content', () => {
    const trigger = mount(
      '<lumen-sidebar-trigger target="app-nav" label="Ignored"><span class="brand-mark"></span> Browse</lumen-sidebar-trigger>'
    )
    const button = triggerButton(trigger)
    const content = query(button, ':scope > .ui-button__content')

    expect(button.className).toBe('ui-button ui-button--ghost ui-button--default-size ui-sidebar-trigger')
    expect(content.querySelector('.ui-sidebar-trigger__icon')).toBeNull()
    expect(content.querySelector('.ui-sr-only')).toBeNull()
    expect(content.querySelector('.brand-mark')).not.toBeNull()
    expect(content.textContent).toBe(' Browse')

    trigger.setAttribute('label', 'Still ignored')

    expect(button.textContent).toBe(' Browse')
  })

  it('keeps one button across reconnects and clones', () => {
    const trigger = mount('<lumen-sidebar-trigger target="app-nav"></lumen-sidebar-trigger>')
    const button = triggerButton(trigger)

    trigger.remove()

    document.body.append(trigger)

    expect(triggerButton(trigger)).toBe(button)

    const clone = trigger.cloneNode(true)

    if (!(clone instanceof HTMLElement)) throw new Error('Expected a cloned trigger')

    document.body.append(clone)

    clone.setAttribute('label', 'Workspace menu')

    expect(query(triggerButton(clone), '.ui-sr-only').textContent).toBe('Workspace menu')
  })

  it('opens a collapsible sidebar by id', () => {
    document.body.innerHTML = `<lumen-sidebar-trigger target="app-nav"></lumen-sidebar-trigger>${sheetMarkup}`

    const button = triggerButton(query(document, 'lumen-sidebar-trigger'))
    const sidebar = query(document, 'lumen-sidebar')

    expect(button.getAttribute('popovertarget')).toBe(sidebar.id)
    expect(button.getAttribute('aria-controls')).toBe(sidebar.id)
    expect(sidebar.getAttribute('popover')).toBe('auto')
  })
})
