// @vitest-environment jsdom
import { afterEach, describe, expect, test as it } from 'vitest'
import { cleanupSidebars, initSidebars } from './runtime/features/sidebar.js'
import { runtimeFeatures } from './runtime/features.js'

const openPopovers = new WeakSet<Element>()

const installPopover = (): void => {
  Object.defineProperty(HTMLElement.prototype, 'matches', {
    configurable: true,
    value: function matches(this: Element, selector: string): boolean {
      return selector === ':popover-open' ? openPopovers.has(this) : Element.prototype.matches.call(this, selector)
    }
  })

  Object.defineProperty(HTMLElement.prototype, 'showPopover', {
    configurable: true,
    value: function showPopover(this: HTMLElement): void {
      openPopovers.add(this)

      this.dispatchEvent(new Event('toggle'))
    }
  })

  Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
    configurable: true,
    value: function hidePopover(this: HTMLElement): void {
      if (openPopovers.delete(this)) this.dispatchEvent(new Event('toggle'))
    }
  })
}

const removePopover = (): void => {
  Reflect.deleteProperty(HTMLElement.prototype, 'matches')

  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
}

// Mirrors the Sidebar.astro sheet output so the runtime is exercised against the real contract.
const renderedSidebar = (attributes = ''): string => `
<aside class="ui-sidebar ui-sidebar--sheet" data-slot="sidebar" data-surface="default" data-variant="default"
  data-collapse="sheet" data-ui-sidebar popover="auto" aria-label="App" ${attributes}>
  <nav aria-label="Workspace"><a href="#inbox">Inbox</a></nav>
</aside>`

describe('Sidebar runtime', () => {
  afterEach(() => {
    cleanupSidebars()

    removePopover()

    document.body.replaceChildren()
  })

  it('registers a lazily loaded runtime feature for the behavior hook', () => {
    const feature = runtimeFeatures.find(candidate => candidate.name === 'sidebar')

    expect(feature?.selector).toBe('[data-ui-sidebar]')
  })

  it('binds each sheet once, skips adapter-owned markup and closes after a link', () => {
    installPopover()

    document.body.innerHTML = `${renderedSidebar('id="astro-nav"')}${renderedSidebar('id="react-nav" data-ui-owner="react"')}`

    initSidebars(document)

    initSidebars(document)

    const [astro, react] = document.querySelectorAll<HTMLElement>('[data-ui-sidebar]')

    expect(astro?.dataset.state).toBe('closed')
    expect(react?.dataset.state).toBeUndefined()

    astro?.showPopover()

    expect(astro?.dataset.state).toBe('open')

    astro?.querySelector('a')?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(astro?.dataset.state).toBe('closed')
  })

  it('cleanup releases every controller', () => {
    installPopover()

    document.body.innerHTML = renderedSidebar('id="astro-nav"')

    initSidebars(document)

    cleanupSidebars()

    expect(document.querySelector<HTMLElement>('[data-ui-sidebar]')?.dataset.state).toBeUndefined()
  })
})
