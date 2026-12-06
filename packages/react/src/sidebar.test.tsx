// @vitest-environment jsdom
import { act, createRef } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, expectTypeOf, test as it, vi } from 'vitest'

import { AppHeader, Sidebar, type SidebarProps, SidebarTrigger, type SidebarTriggerProps } from './index.js'

// jsdom has no Popover API: this fake tracks open popovers and fires `toggle` like a browser.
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

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  installPopover()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  removePopover()
  vi.unstubAllGlobals()
})

const query = (selector: string): HTMLElement => {
  const element = container.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const renderSheet = (): HTMLElement => {
  act(() => {
    root.render(
      <Sidebar aria-label="App" collapse="sheet" id="app-nav">
        <a
          href="/inbox"
          onClick={event => {
            event.preventDefault()
          }}
        >
          Inbox
        </a>
      </Sidebar>
    )
  })

  return query('#app-nav')
}

describe('Sidebar', () => {
  it('keeps the existing markup without collapse', () => {
    const expected =
      '<aside class="ui-sidebar" data-slot="sidebar" data-surface="default" data-variant="default" aria-label="App" id="app-nav"></aside>'

    expect(renderToStaticMarkup(<Sidebar aria-label="App" id="app-nav" />)).toBe(expected)
    expect(renderToStaticMarkup(<Sidebar aria-label="App" collapse="none" id="app-nav" />)).toBe(expected)
    expect(renderToStaticMarkup(<Sidebar glass="subtle" variant="unstyled" />)).toBe(
      '<aside class="ui-sidebar ui-sidebar--unstyled ui-sidebar--glass ui-glass-subtle" data-slot="sidebar" data-surface="glass" data-variant="unstyled"></aside>'
    )
  })

  it('renders the sheet popover contract owned by React and requires its id', () => {
    expectTypeOf<{ collapse: 'sheet'; id: string }>().toExtend<SidebarProps>()
    expectTypeOf<{ collapse: 'sheet' }>().not.toExtend<SidebarProps>()
    expectTypeOf<{ 'aria-label': string }>().toExtend<SidebarProps>()
    expectTypeOf<Extract<keyof SidebarProps, 'popover'>>().toBeNever()

    expect(renderToStaticMarkup(<Sidebar aria-label="App" collapse="sheet" id="app-nav" />)).toBe(
      '<aside class="ui-sidebar ui-sidebar--sheet" data-slot="sidebar" data-surface="default" data-variant="default" data-collapse="sheet" data-ui-sidebar="" popover="auto" data-ui-owner="react" aria-label="App" id="app-nav"></aside>'
    )
    expect(renderToStaticMarkup(<Sidebar className="app-nav" collapse="sheet" glass id="app-nav" />)).toContain(
      'class="ui-sidebar ui-sidebar--sheet ui-sidebar--glass app-nav"'
    )
  })

  it('mirrors the popover state and closes after a client-routed link', () => {
    const sidebar = renderSheet()

    expect(sidebar.getAttribute('popover')).toBe('auto')
    expect(sidebar.dataset.state).toBe('closed')

    act(() => {
      sidebar.showPopover()
    })

    expect(sidebar.dataset.state).toBe('open')

    // React's root listener prevents navigation after the sidebar has seen the plain activation.
    act(() => {
      query('a[href="/inbox"]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })

    expect(sidebar.dataset.state).toBe('closed')
  })

  it('destroys the controller on unmount', () => {
    const sidebar = renderSheet()

    act(() => {
      root.unmount()
    })

    expect(sidebar.dataset.state).toBeUndefined()

    sidebar.showPopover()

    expect(sidebar.dataset.state).toBeUndefined()
  })

  it('destroys the controller when the sidebar stops collapsing', () => {
    const sidebar = renderSheet()

    act(() => {
      root.render(<Sidebar aria-label="App" id="app-nav" />)
    })

    const plain = query('#app-nav')

    expect(sidebar.dataset.state).toBeUndefined()
    expect(plain.hasAttribute('popover')).toBe(false)
    expect(plain.hasAttribute('data-ui-owner')).toBe(false)
    expect(plain.dataset.state).toBeUndefined()

    sidebar.showPopover()

    expect(sidebar.dataset.state).toBeUndefined()
  })

  it('preserves consumer refs with and without collapse', () => {
    const sheetRef = createRef<HTMLElement>()
    const plainRef = createRef<HTMLElement>()

    act(() => {
      root.render(
        <>
          <Sidebar aria-label="App" collapse="sheet" id="app-nav" ref={sheetRef} />
          <Sidebar aria-label="Filters" id="filters" ref={plainRef} />
        </>
      )
    })

    expect(sheetRef.current).toBe(query('#app-nav'))
    expect(plainRef.current).toBe(query('#filters'))
  })

  it.each(['none', 'sheet'] as const)('preserves callback ref cleanup with collapse=%s', collapse => {
    const firstCleanup = vi.fn()
    const nextCleanup = vi.fn()
    const firstRef = vi.fn((element: HTMLElement | null) => (element ? firstCleanup : undefined))
    const nextRef = vi.fn((element: HTMLElement | null) => (element ? nextCleanup : undefined))

    act(() => {
      root.render(<Sidebar aria-label="App" collapse={collapse} id="app-nav" ref={firstRef} />)
    })
    const sidebar = query('#app-nav')
    expect(firstRef).toHaveBeenCalledExactlyOnceWith(sidebar)

    act(() => {
      root.render(<Sidebar aria-label="Updated app" collapse={collapse} id="app-nav" ref={firstRef} />)
    })
    expect(firstRef).toHaveBeenCalledTimes(1)
    expect(firstCleanup).not.toHaveBeenCalled()

    act(() => {
      root.render(<Sidebar aria-label="App" collapse={collapse} id="app-nav" ref={nextRef} />)
    })
    expect(firstCleanup).toHaveBeenCalledTimes(1)
    expect(firstRef).not.toHaveBeenCalledWith(null)
    expect(nextRef).toHaveBeenCalledExactlyOnceWith(sidebar)

    act(() => {
      root.render(null)
    })
    expect(firstCleanup).toHaveBeenCalledTimes(1)
    expect(nextCleanup).toHaveBeenCalledTimes(1)
    expect(nextRef).not.toHaveBeenCalledWith(null)
  })
})

describe('SidebarTrigger', () => {
  it('renders a ghost icon button that toggles the sheet', () => {
    expectTypeOf<SidebarTriggerProps['target']>().toEqualTypeOf<string>()
    expectTypeOf<Extract<keyof SidebarTriggerProps, 'popoverTarget' | 'popoverTargetAction'>>().toBeNever()

    expect(renderToStaticMarkup(<SidebarTrigger target="app-nav" />)).toBe(
      '<button class="ui-button ui-button--ghost ui-button--icon ui-sidebar-trigger" data-slot="sidebar-trigger" type="button" aria-controls="app-nav" data-action="toggle" popoverTarget="app-nav" popoverTargetAction="toggle"><span class="ui-button__content"><span aria-hidden="true" class="ui-sidebar-trigger__icon"></span><span class="ui-sr-only">Menu</span></span></button>'
    )
  })

  it('hides the sheet with the close action', () => {
    expect(renderToStaticMarkup(<SidebarTrigger action="close" target="app-nav" />)).toBe(
      '<button class="ui-button ui-button--ghost ui-button--icon ui-sidebar-trigger" data-slot="sidebar-trigger" type="button" aria-controls="app-nav" data-action="close" popoverTarget="app-nav" popoverTargetAction="hide"><span class="ui-button__content"><span aria-hidden="true" class="ui-sidebar-trigger__icon"></span><span class="ui-sr-only">Close menu</span></span></button>'
    )
  })

  it('names the default icon from the label', () => {
    expect(renderToStaticMarkup(<SidebarTrigger label=" Navigation " target="app-nav" />)).toContain(
      '<span class="ui-sr-only">Navigation</span>'
    )
  })

  it('replaces the icon and hidden label with its children', () => {
    const markup = renderToStaticMarkup(
      <SidebarTrigger label="Ignored" target="app-nav">
        Browse
      </SidebarTrigger>
    )

    expect(markup).toContain('class="ui-button ui-button--ghost ui-button--default-size ui-sidebar-trigger"')
    expect(markup).toContain('<span class="ui-button__content">Browse</span>')
    expect(markup).not.toContain('ui-sidebar-trigger__icon')
    expect(markup).not.toContain('ui-sr-only')
    expect(markup).not.toContain('Ignored')
  })

  it('sets the native popover target attributes and forwards its ref', () => {
    const ref = createRef<HTMLButtonElement>()

    act(() => {
      root.render(<SidebarTrigger className="app-menu" data-testid="menu" ref={ref} target="app-nav" />)
    })

    const trigger = query('[data-slot="sidebar-trigger"]')

    expect(ref.current).toBe(trigger)
    expect(trigger.getAttribute('popovertarget')).toBe('app-nav')
    expect(trigger.getAttribute('popovertargetaction')).toBe('toggle')
    expect(trigger.getAttribute('aria-controls')).toBe('app-nav')
    expect(trigger.getAttribute('data-testid')).toBe('menu')
    expect(trigger.classList.contains('app-menu')).toBe(true)
  })

  it('composes into the AppHeader leading slot', () => {
    const markup = renderToStaticMarkup(<AppHeader leading={<SidebarTrigger target="app-nav" />}>Projects</AppHeader>)

    expect(markup).toContain(
      '<div class="ui-app-header__leading" data-slot="app-header-leading"><button class="ui-button ui-button--ghost ui-button--icon ui-sidebar-trigger"'
    )
  })
})
