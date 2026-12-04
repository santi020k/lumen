// @vitest-environment jsdom
import { act, createElement, createRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Button, Menubar, Toggle, ToggleGroup, Toolbar } from './components.js'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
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
  vi.restoreAllMocks()
})

const render = (node: ReactNode): void => {
  act(() => {
    root.render(node)
  })
}

const flushMicrotasks = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
  })
}

const getElement = (id: string): HTMLElement => {
  const node = document.getElementById(id)

  if (!node) throw new Error(`Missing element #${id}`)

  return node
}

const getButton = (id: string): HTMLButtonElement => {
  const node = getElement(id)

  if (!(node instanceof HTMLButtonElement)) throw new Error(`Expected button #${id}`)

  return node
}

const getFieldset = (id: string): HTMLFieldSetElement => {
  const node = getElement(id)

  if (!(node instanceof HTMLFieldSetElement)) throw new Error(`Expected fieldset #${id}`)

  return node
}

const press = (target: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  act(() => {
    target.dispatchEvent(event)
  })

  return event
}

const focusElement = (target: HTMLElement): void => {
  act(() => {
    target.focus()
  })
}

const DynamicToolbarFieldset = ({ allDisabled }: { allDisabled: boolean }) => (
  <fieldset disabled={allDisabled} id="outer-fieldset">
    <Toolbar>
      <Button id="first-disabled">First</Button>
      <Button id="second-disabled">Second</Button>
    </Toolbar>
  </fieldset>
)

test('keeps static SSR markup byte-for-byte identical to the Dioxus toolbar fixtures', () => {
  const defaultMarkup = renderToStaticMarkup(
    <Toolbar>
      <Button size="sm">Bold</Button>
    </Toolbar>
  )
  const verticalMarkup = renderToStaticMarkup(
    <Toolbar aria-label="Formatting" className="extra" orientation="vertical">
      <Button size="sm">Italic</Button>
    </Toolbar>
  )

  expect(defaultMarkup).toBe(
    [
      '<div aria-label="Toolbar" aria-orientation="horizontal" class="ui-toolbar"',
      ' data-orientation="horizontal" data-ui-toolbar="true" role="toolbar">',
      '<button class="ui-button ui-button--default ui-button--sm" data-slot="button" type="button">',
      '<span class="ui-button__content">Bold</span></button></div>'
    ].join('')
  )
  expect(verticalMarkup).toBe(
    [
      '<div aria-label="Formatting" aria-orientation="vertical" class="ui-toolbar ui-toolbar--vertical extra"',
      ' data-orientation="vertical" data-ui-toolbar="true" role="toolbar">',
      '<button class="ui-button ui-button--default ui-button--sm" data-slot="button" type="button">',
      '<span class="ui-button__content">Italic</span></button></div>'
    ].join('')
  )
  expect(defaultMarkup).not.toContain('data-ui-owner')
  expect(defaultMarkup).not.toContain('data-ui-bound')
  expect(verticalMarkup).not.toContain('data-ui-owner')
  expect(verticalMarkup).not.toContain('data-ui-bound')
})

test('keeps static SSR markup byte-for-byte identical to the Dioxus menubar fixtures', () => {
  const defaultMarkup = renderToStaticMarkup(
    <Menubar aria-label="Application">
      <button role="menuitem" type="button">
        File
      </button>
      <button disabled role="menuitem" type="button">
        Edit
      </button>
    </Menubar>
  )
  const glassMarkup = renderToStaticMarkup(
    <Menubar glass="subtle">
      <button role="menuitem" type="button">
        View
      </button>
    </Menubar>
  )

  expect(defaultMarkup).toBe(
    [
      '<nav class="ui-menubar" data-surface="default" data-ui-menubar="true" aria-label="Application">',
      '<button role="menuitem" type="button">File</button>',
      '<button disabled="" role="menuitem" type="button">Edit</button></nav>'
    ].join('')
  )
  expect(glassMarkup).toBe(
    [
      '<nav class="ui-menubar ui-menubar--glass ui-glass-subtle" data-surface="glass" data-ui-menubar="true">',
      '<button role="menuitem" type="button">View</button></nav>'
    ].join('')
  )
  expect(defaultMarkup).not.toContain('data-ui-owner')
  expect(defaultMarkup).not.toContain('data-ui-bound')
  expect(glassMarkup).not.toContain('data-ui-owner')
  expect(glassMarkup).not.toContain('data-ui-bound')
})

test('initializes roving tabIndex, excludes nested controls, and forwards object and cleanup refs', () => {
  const toolbarRef = createRef<HTMLDivElement>()
  const menubarRef = createRef<HTMLElement>()

  render(
    <>
      <Toolbar id="toolbar" ref={toolbarRef}>
        <Button id="toolbar-button">Copy</Button>
        <Toggle id="toolbar-toggle">Bold</Toggle>
        <a href="#formatting-guide" id="toolbar-link">
          Formatting guide
        </a>
        {createElement('span', { id: 'toolbar-menu', role: 'menuitem' }, 'Actions')}
        {createElement(
          'div',
          { id: 'toolbar-composite', role: 'button' },
          createElement('button', { id: 'nested-toolbar-button', type: 'button' }, 'Nested'),
          createElement('input', { 'aria-label': 'Filter actions', id: 'nested-toolbar-input', type: 'text' })
        )}
      </Toolbar>
      <Menubar aria-label="Application" id="menubar" ref={menubarRef}>
        {createElement('span', { id: 'leading-menuitem', role: 'menuitem' }, 'File')}
        <button id="menubar-edit" role="menuitem" type="button">
          Edit
        </button>
        <a href="#help-center" id="menubar-help">
          Help center
        </a>
      </Menubar>
    </>
  )

  const toolbar = getElement('toolbar')
  const menubar = getElement('menubar')

  expect(toolbarRef.current).toBe(toolbar)
  expect(toolbar.dataset.uiBound).toBe('true')
  expect(getButton('toolbar-button').getAttribute('tabindex')).toBe('0')
  expect(getButton('toolbar-button').tabIndex).toBe(0)
  expect(getButton('toolbar-toggle').tabIndex).toBe(-1)
  expect(getElement('toolbar-link').tabIndex).toBe(-1)
  expect(getElement('toolbar-menu').tabIndex).toBe(-1)
  expect(getElement('toolbar-composite').tabIndex).toBe(-1)
  expect(getButton('nested-toolbar-button').hasAttribute('tabindex')).toBe(false)

  focusElement(getButton('nested-toolbar-button'))
  expect(press(getButton('nested-toolbar-button'), 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(getButton('nested-toolbar-button'))

  focusElement(getElement('nested-toolbar-input'))
  expect(press(getElement('nested-toolbar-input'), 'ArrowLeft').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(getElement('nested-toolbar-input'))

  expect(menubarRef.current).toBe(menubar)
  expect(menubar.tagName).toBe('NAV')
  expect(menubar.dataset.uiBound).toBe('true')
  expect(getElement('leading-menuitem').getAttribute('tabindex')).toBe('0')
  expect(getElement('leading-menuitem').tabIndex).toBe(0)
  expect(getButton('menubar-edit').tabIndex).toBe(-1)
  expect(getElement('menubar-help').tabIndex).toBe(-1)

  const toolbarCleanup = vi.fn<() => void>()
  const menubarCleanup = vi.fn<() => void>()
  const toolbarCallbackNodes: (HTMLDivElement | null)[] = []
  const menubarCallbackNodes: (HTMLElement | null)[] = []

  render(
    <>
      <Toolbar
        id="cleanup-toolbar"
        key="cleanup-toolbar"
        ref={node => {
          toolbarCallbackNodes.push(node)

          return () => {
            toolbarCleanup()
          }
        }}
      >
        <Button id="cleanup-toolbar-button">Cut</Button>
      </Toolbar>
      <Menubar
        aria-label="Workspace"
        id="cleanup-menubar"
        key="cleanup-menubar"
        ref={node => {
          menubarCallbackNodes.push(node)

          return () => {
            menubarCleanup()
          }
        }}
      >
        <button id="cleanup-menubar-button" role="menuitem" type="button">
          Window
        </button>
      </Menubar>
    </>
  )

  expect(toolbarCallbackNodes).toEqual([getElement('cleanup-toolbar')])
  expect(menubarCallbackNodes).toEqual([getElement('cleanup-menubar')])
  expect(toolbarCleanup).not.toHaveBeenCalled()
  expect(menubarCleanup).not.toHaveBeenCalled()

  render(null)
  expect(toolbarCleanup).toHaveBeenCalledOnce()
  expect(menubarCleanup).toHaveBeenCalledOnce()
  expect(toolbarCallbackNodes).toHaveLength(1)
  expect(menubarCallbackNodes).toHaveLength(1)
})

test('roves Toolbar focus with arrow, Home, and End keys without altering state or emitting events', () => {
  const onPressedChange = vi.fn()
  const onClick = vi.fn()
  const onChange = vi.fn()
  const onInput = vi.fn()
  const onIntent = vi.fn()

  container.addEventListener('click', onClick)
  container.addEventListener('change', onChange)
  container.addEventListener('input', onInput)
  container.addEventListener('ui:toggle-intent', onIntent)

  render(
    <Toolbar aria-label="Editor formatting">
      <Button id="copy">Copy</Button>
      <Toggle id="bold" onPressedChange={onPressedChange}>
        Bold
      </Toggle>
      <Toggle id="italic" onPressedChange={onPressedChange} pressed>
        Italic
      </Toggle>
      <a href="#keyboard-shortcuts" id="shortcuts">
        Keyboard shortcuts
      </a>
      {createElement('span', { id: 'more-actions', role: 'button' }, 'More actions')}
    </Toolbar>
  )

  const copy = getButton('copy')
  const bold = getButton('bold')
  const italic = getButton('italic')
  const shortcuts = getElement('shortcuts')
  const moreActions = getElement('more-actions')

  focusElement(copy)

  const steps = [
    ['ArrowRight', bold],
    ['ArrowDown', italic],
    ['ArrowRight', shortcuts],
    ['ArrowDown', moreActions],
    ['ArrowRight', copy],
    ['ArrowLeft', moreActions],
    ['ArrowUp', shortcuts],
    ['Home', copy],
    ['End', moreActions]
  ] as const

  let current: HTMLElement = copy

  for (const [key, expected] of steps) {
    expect(press(current, key).defaultPrevented).toBe(true)
    current = expected
    expect(document.activeElement).toBe(expected)
    expect(expected.tabIndex).toBe(0)
  }

  expect(copy.tabIndex).toBe(-1)
  expect(bold.getAttribute('aria-pressed')).toBe('false')
  expect(italic.getAttribute('aria-pressed')).toBe('true')
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(onClick).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
  expect(onInput).not.toHaveBeenCalled()
  expect(onIntent).not.toHaveBeenCalled()

  render(
    <Toolbar aria-label="Vertical tools" key="vertical" orientation="vertical">
      <Button id="vertical-top">Top</Button>
      <Button id="vertical-middle">Middle</Button>
      <Button id="vertical-bottom">Bottom</Button>
    </Toolbar>
  )

  const verticalTop = getButton('vertical-top')
  const verticalMiddle = getButton('vertical-middle')
  const verticalBottom = getButton('vertical-bottom')

  focusElement(verticalTop)
  expect(press(verticalTop, 'ArrowDown').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(verticalMiddle)
  expect(press(verticalMiddle, 'End').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(verticalBottom)
  expect(press(verticalBottom, 'ArrowDown').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(verticalTop)
  expect(press(verticalTop, 'ArrowUp').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(verticalBottom)
  expect(press(verticalBottom, 'Home').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(verticalTop)
})

test('roves Menubar focus with arrow, Home, and End keys without emitting activation events', () => {
  const onClick = vi.fn()
  const onChange = vi.fn()
  const onInput = vi.fn()
  const onIntent = vi.fn()

  container.addEventListener('click', onClick)
  container.addEventListener('change', onChange)
  container.addEventListener('input', onInput)
  container.addEventListener('ui:toggle-intent', onIntent)

  render(
    <Menubar aria-label="Application">
      <button aria-expanded="false" id="file" role="menuitem" type="button">
        File
      </button>
      <button aria-expanded="false" id="edit" role="menuitem" type="button">
        Edit
      </button>
      <Toggle id="preview-toggle" pressed>
        Preview
      </Toggle>
      <a href="#help-guide" id="help">
        Help guide
      </a>
    </Menubar>
  )

  const file = getButton('file')
  const edit = getButton('edit')
  const preview = getButton('preview-toggle')
  const help = getElement('help')

  focusElement(file)

  const steps = [
    ['ArrowRight', edit],
    ['ArrowDown', preview],
    ['ArrowRight', help],
    ['ArrowRight', file],
    ['ArrowLeft', help],
    ['ArrowUp', preview],
    ['Home', file],
    ['End', help]
  ] as const

  let current: HTMLElement = file

  for (const [key, expected] of steps) {
    expect(press(current, key).defaultPrevented).toBe(true)
    current = expected
    expect(document.activeElement).toBe(expected)
    expect(expected.tabIndex).toBe(0)
  }

  expect(file.getAttribute('aria-expanded')).toBe('false')
  expect(edit.getAttribute('aria-expanded')).toBe('false')
  expect(preview.getAttribute('aria-pressed')).toBe('true')
  expect(onClick).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
  expect(onInput).not.toHaveBeenCalled()
  expect(onIntent).not.toHaveBeenCalled()
})

test('keeps aria-disabled items focusable while skipping disabled, hidden, inert, and fieldset items', async () => {
  render(
    <>
      <Menubar aria-label="Application">
        <button id="menu-file" role="menuitem" type="button">
          File
        </button>
        <button aria-disabled="true" id="menu-edit" role="menuitem" type="button">
          Edit
        </button>
        <button id="menu-view" role="menuitem" type="button">
          View
        </button>
      </Menubar>
      <Toolbar aria-label="Formatting">
        <Button disabled id="disabled-start">
          Unavailable start
        </Button>
        <fieldset disabled id="toolbar-fieldset">
          <legend>
            <Button id="legend-item">Legend</Button>
          </legend>
          <Button id="fieldset-body">Body</Button>
        </fieldset>
        <span hidden>
          <Button id="hidden-item">Hidden</Button>
        </span>
        <span inert>
          <Button id="inert-item">Inert</Button>
        </span>
        {createElement('span', { 'aria-disabled': 'true', id: 'unavailable-menu', role: 'menuitem' }, 'Unavailable')}
        <a href="#last-command" id="last-link">
          Last command
        </a>
        <Button disabled id="disabled-end">
          Unavailable end
        </Button>
      </Toolbar>
    </>
  )

  const menuFile = getButton('menu-file')
  const menuEdit = getButton('menu-edit')
  const menuView = getButton('menu-view')

  expect(menuFile.tabIndex).toBe(0)
  expect(menuEdit.tabIndex).toBe(-1)
  expect(menuView.tabIndex).toBe(-1)

  focusElement(menuFile)
  press(menuFile, 'ArrowRight')
  expect(document.activeElement).toBe(menuEdit)
  expect(menuEdit.tabIndex).toBe(0)

  press(menuEdit, 'ArrowRight')
  expect(document.activeElement).toBe(menuView)
  expect(menuView.tabIndex).toBe(0)

  const disabledStart = getButton('disabled-start')
  const legendItem = getButton('legend-item')
  const fieldsetBody = getButton('fieldset-body')
  const hiddenItem = getButton('hidden-item')
  const inertItem = getButton('inert-item')
  const unavailableMenu = getElement('unavailable-menu')
  const lastLink = getElement('last-link')
  const disabledEnd = getButton('disabled-end')

  expect(disabledStart.tabIndex).toBe(-1)
  expect(legendItem.tabIndex).toBe(0)
  expect(fieldsetBody.matches(':disabled')).toBe(true)
  expect(fieldsetBody.tabIndex).toBe(-1)
  expect(hiddenItem.tabIndex).toBe(-1)
  expect(inertItem.tabIndex).toBe(-1)
  expect(disabledEnd.tabIndex).toBe(-1)

  focusElement(legendItem)
  press(legendItem, 'End')
  expect(document.activeElement).toBe(lastLink)

  press(lastLink, 'ArrowRight')
  expect(document.activeElement).toBe(legendItem)

  press(legendItem, 'ArrowLeft')
  expect(document.activeElement).toBe(lastLink)

  press(lastLink, 'ArrowLeft')
  expect(document.activeElement).toBe(unavailableMenu)
  expect(unavailableMenu.tabIndex).toBe(0)

  press(unavailableMenu, 'Home')
  expect(document.activeElement).toBe(legendItem)

  // Re-enabling the fieldset makes its body button navigable immediately.
  getFieldset('toolbar-fieldset').disabled = false
  await flushMicrotasks()
  press(legendItem, 'ArrowRight')
  expect(document.activeElement).toBe(fieldsetBody)

  // Navigating away from a dynamically disabled focused item still works, while hidden sources stay inert.
  fieldsetBody.disabled = true
  press(fieldsetBody, 'ArrowRight')
  expect(document.activeElement).toBe(unavailableMenu)

  press(unavailableMenu, 'ArrowRight')
  expect(document.activeElement).toBe(lastLink)
  expect(lastLink.tabIndex).toBe(0)

  lastLink.hidden = true
  await flushMicrotasks()
  expect(press(lastLink, 'Home').defaultPrevented).toBe(false)
  expect(legendItem.tabIndex).toBe(0)
  expect(unavailableMenu.tabIndex).toBe(-1)
  expect(lastLink.tabIndex).toBe(-1)
})

test('retains an entry point on an entirely disabled Toolbar and syncs Menubar availability updates', () => {
  render(<DynamicToolbarFieldset allDisabled />)

  const first = getButton('first-disabled')
  const second = getButton('second-disabled')

  expect(first.matches(':disabled')).toBe(true)
  expect(first.tabIndex).toBe(0)
  expect(second.tabIndex).toBe(-1)
  expect(press(first, 'ArrowRight').defaultPrevented).toBe(false)

  getFieldset('outer-fieldset').disabled = false
  expect(first.tabIndex).toBe(0)
  expect(second.tabIndex).toBe(-1)

  focusElement(first)
  press(first, 'End')
  expect(document.activeElement).toBe(second)

  render(
    <Menubar aria-label="Dynamic menu" key="dynamic-menubar">
      <button disabled id="dynamic-first" role="menuitem" type="button">
        First
      </button>
      <button id="dynamic-second" role="menuitem" type="button">
        Second
      </button>
    </Menubar>
  )

  expect(getButton('dynamic-first').tabIndex).toBe(-1)
  expect(getButton('dynamic-second').tabIndex).toBe(0)

  render(
    <Menubar aria-label="Dynamic menu" key="dynamic-menubar">
      <button disabled id="dynamic-first" role="menuitem" type="button">
        First
      </button>
      <button disabled id="dynamic-second" role="menuitem" type="button">
        Second
      </button>
      <button id="dynamic-third" role="menuitem" type="button">
        Third
      </button>
    </Menubar>
  )

  expect(getButton('dynamic-second').tabIndex).toBe(-1)
  expect(getButton('dynamic-third').tabIndex).toBe(0)
})

test('reverses horizontal arrows in RTL and resolves SVG descendant targets on Toolbar and Menubar', () => {
  render(
    <>
      <Toolbar aria-label="RTL formatting" dir="rtl">
        <Button id="toolbar-first">
          <svg aria-hidden="true" id="toolbar-icon" viewBox="0 0 16 16">
            <path d="M2 2h12" />
          </svg>
          First
        </Button>
        <Button id="toolbar-second">Second</Button>
        <Button id="toolbar-third">Third</Button>
      </Toolbar>
      <Menubar aria-label="RTL menu" dir="rtl">
        <button id="menubar-first" role="menuitem" type="button">
          <svg aria-hidden="true" id="menubar-icon" viewBox="0 0 16 16">
            <path d="M2 2h12" />
          </svg>
          File
        </button>
        <button id="menubar-second" role="menuitem" type="button">
          Edit
        </button>
        <button id="menubar-third" role="menuitem" type="button">
          View
        </button>
      </Menubar>
    </>
  )

  const toolbarFirst = getButton('toolbar-first')
  const toolbarSecond = getButton('toolbar-second')
  const toolbarThird = getButton('toolbar-third')
  const toolbarIcon = document.getElementById('toolbar-icon')

  if (!(toolbarIcon instanceof SVGElement)) throw new Error('Missing Toolbar SVG icon')

  focusElement(toolbarFirst)
  press(toolbarFirst, 'ArrowRight')
  expect(document.activeElement).toBe(toolbarThird)

  press(toolbarThird, 'ArrowLeft')
  expect(document.activeElement).toBe(toolbarFirst)

  const toolbarSvgEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' })

  act(() => {
    toolbarIcon.dispatchEvent(toolbarSvgEvent)
  })
  expect(toolbarSvgEvent.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(toolbarSecond)

  press(toolbarSecond, 'ArrowDown')
  expect(document.activeElement).toBe(toolbarThird)
  press(toolbarThird, 'ArrowUp')
  expect(document.activeElement).toBe(toolbarSecond)
  press(toolbarSecond, 'Home')
  expect(document.activeElement).toBe(toolbarFirst)
  press(toolbarFirst, 'End')
  expect(document.activeElement).toBe(toolbarThird)

  const menubarFirst = getButton('menubar-first')
  const menubarSecond = getButton('menubar-second')
  const menubarThird = getButton('menubar-third')
  const menubarIcon = document.getElementById('menubar-icon')

  if (!(menubarIcon instanceof SVGElement)) throw new Error('Missing Menubar SVG icon')

  focusElement(menubarFirst)
  press(menubarFirst, 'ArrowRight')
  expect(document.activeElement).toBe(menubarThird)

  press(menubarThird, 'ArrowLeft')
  expect(document.activeElement).toBe(menubarFirst)

  const menubarSvgEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' })

  act(() => {
    menubarIcon.dispatchEvent(menubarSvgEvent)
  })
  expect(menubarSvgEvent.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(menubarSecond)
  expect(menubarSecond.tabIndex).toBe(0)

  press(menubarSecond, 'ArrowDown')
  expect(document.activeElement).toBe(menubarThird)
  press(menubarThird, 'ArrowUp')
  expect(document.activeElement).toBe(menubarSecond)
  press(menubarSecond, 'Home')
  expect(document.activeElement).toBe(menubarFirst)
  press(menubarFirst, 'End')
  expect(document.activeElement).toBe(menubarThird)
})

test('isolates nested roving groups across Toolbar, ToggleGroup, and Menubar', () => {
  render(
    <Toolbar aria-label="Editor controls" id="outer-toolbar">
      <Button id="outer-start">Start</Button>
      <ToggleGroup aria-label="Text formatting" id="inner-toggle-group" role="group">
        <Toggle id="toggle-1">Bold</Toggle>
        <Toggle id="toggle-2">Italic</Toggle>
      </ToggleGroup>
      <Menubar aria-label="Nested menu" id="inner-menubar">
        <button id="menu-1" role="menuitem" type="button">
          File
        </button>
        <button id="menu-2" role="menuitem" type="button">
          Edit
        </button>
      </Menubar>
      <div data-ui-toolbar id="raw-nested-toolbar">
        <button id="raw-child" type="button">
          Raw tool
        </button>
      </div>
      <Button id="outer-end">End</Button>
    </Toolbar>
  )

  const outerStart = getButton('outer-start')
  const outerEnd = getButton('outer-end')
  const toggle1 = getButton('toggle-1')
  const toggle2 = getButton('toggle-2')
  const menu1 = getButton('menu-1')
  const menu2 = getButton('menu-2')
  const rawChild = getButton('raw-child')

  expect(outerStart.tabIndex).toBe(0)
  expect(outerEnd.tabIndex).toBe(-1)
  expect(toggle1.tabIndex).toBe(0)
  expect(toggle2.tabIndex).toBe(-1)
  expect(menu1.tabIndex).toBe(0)
  expect(menu2.tabIndex).toBe(-1)
  expect(rawChild.hasAttribute('tabindex')).toBe(false)

  focusElement(outerStart)
  press(outerStart, 'ArrowRight')
  expect(document.activeElement).toBe(outerEnd)
  expect(outerEnd.tabIndex).toBe(0)

  focusElement(toggle1)
  press(toggle1, 'ArrowRight')
  expect(document.activeElement).toBe(toggle2)
  expect(toggle2.tabIndex).toBe(0)
  expect(outerEnd.tabIndex).toBe(0)
  expect(outerStart.tabIndex).toBe(-1)

  focusElement(menu1)
  press(menu1, 'ArrowRight')
  expect(document.activeElement).toBe(menu2)
  expect(menu2.tabIndex).toBe(0)
  expect(outerEnd.tabIndex).toBe(0)

  focusElement(rawChild)
  expect(press(rawChild, 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(rawChild)
})

test('respects foreign data-ui-owner boundaries, React ancestors, and dynamic owner transitions', async () => {
  render(
    <>
      <Toolbar data-ui-owner="astro" id="astro-toolbar">
        <Button id="astro-button-1">Astro 1</Button>
        <Button id="astro-button-2">Astro 2</Button>
      </Toolbar>
      <div data-ui-owner="elements">
        <Menubar aria-label="Elements menu" id="elements-menubar">
          <button id="elements-item-1" role="menuitem" type="button">
            File
          </button>
          <button id="elements-item-2" role="menuitem" type="button">
            Edit
          </button>
        </Menubar>
      </div>
      <div data-ui-owner="react">
        <Menubar aria-label="React menu" id="react-menubar">
          <button id="react-item-1" role="menuitem" type="button">
            File
          </button>
          <span data-ui-owner="astro">
            <button id="foreign-descendant" role="menuitem" type="button">
              Foreign
            </button>
          </span>
          <span data-ui-owner="react">
            <button id="nested-react-descendant" role="menuitem" type="button">
              Nested React
            </button>
          </span>
          <button id="react-item-2" role="menuitem" type="button">
            View
          </button>
        </Menubar>
      </div>
    </>
  )

  expect(getElement('astro-toolbar').dataset.uiBound).toBeUndefined()
  expect(getButton('astro-button-1').hasAttribute('tabindex')).toBe(false)
  focusElement(getButton('astro-button-1'))
  expect(press(getButton('astro-button-1'), 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(getButton('astro-button-1'))

  expect(getElement('elements-menubar').dataset.uiBound).toBeUndefined()
  expect(getButton('elements-item-1').hasAttribute('tabindex')).toBe(false)

  const reactItem1 = getButton('react-item-1')
  const reactItem2 = getButton('react-item-2')
  const foreignDescendant = getButton('foreign-descendant')
  const nestedReactDescendant = getButton('nested-react-descendant')

  expect(getElement('react-menubar').dataset.uiBound).toBe('true')
  expect(reactItem1.tabIndex).toBe(0)
  expect(reactItem2.tabIndex).toBe(-1)
  expect(foreignDescendant.hasAttribute('tabindex')).toBe(false)
  expect(nestedReactDescendant.hasAttribute('tabindex')).toBe(false)

  focusElement(reactItem1)
  press(reactItem1, 'ArrowRight')
  expect(document.activeElement).toBe(reactItem2)

  focusElement(foreignDescendant)
  expect(press(foreignDescendant, 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(foreignDescendant)

  focusElement(nestedReactDescendant)
  expect(press(nestedReactDescendant, 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(nestedReactDescendant)

  render(
    <Toolbar data-ui-owner="astro" id="dynamic-owner-toolbar" key="dynamic-owner">
      <Button id="dynamic-owner-1">First</Button>
      <Button id="dynamic-owner-2">Second</Button>
    </Toolbar>
  )

  const dynamicToolbar = getElement('dynamic-owner-toolbar')

  expect(dynamicToolbar.dataset.uiBound).toBeUndefined()
  expect(getButton('dynamic-owner-1').hasAttribute('tabindex')).toBe(false)

  render(
    <Toolbar id="dynamic-owner-toolbar" key="dynamic-owner">
      <Button id="dynamic-owner-1">First</Button>
      <Button id="dynamic-owner-2">Second</Button>
    </Toolbar>
  )

  expect(dynamicToolbar.dataset.uiBound).toBe('true')
  expect(getButton('dynamic-owner-1').getAttribute('tabindex')).toBe('0')
  expect(getButton('dynamic-owner-2').getAttribute('tabindex')).toBe('-1')
  focusElement(getButton('dynamic-owner-1'))
  press(getButton('dynamic-owner-1'), 'ArrowRight')
  expect(document.activeElement).toBe(getButton('dynamic-owner-2'))

  render(
    <Toolbar data-ui-owner="elements" id="dynamic-owner-toolbar" key="dynamic-owner">
      <Button id="dynamic-owner-1">First</Button>
      <Button id="dynamic-owner-2">Second</Button>
    </Toolbar>
  )

  expect(dynamicToolbar.dataset.uiBound).toBeUndefined()
  focusElement(getButton('dynamic-owner-2'))
  expect(press(getButton('dynamic-owner-2'), 'ArrowLeft').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(getButton('dynamic-owner-2'))

  render(
    <Toolbar data-ui-owner="react" id="dynamic-owner-toolbar" key="dynamic-owner">
      <Button id="dynamic-owner-1">First</Button>
      <Button id="dynamic-owner-2">Second</Button>
    </Toolbar>
  )

  expect(dynamicToolbar.dataset.uiBound).toBe('true')
  dynamicToolbar.setAttribute('data-ui-owner', 'astro')
  await flushMicrotasks()
  expect(dynamicToolbar.dataset.uiBound).toBeUndefined()
})

test('syncs focus, invokes consumer handlers first, and honors defaultPrevented and ignored keys', () => {
  const focusOrder: string[] = []
  const keyOrder: string[] = []
  let cancelToolbar = false

  render(
    <>
      <Toolbar
        onFocus={() => {
          focusOrder.push('toolbar')
        }}
        onKeyDown={event => {
          keyOrder.push('toolbar')
          if (cancelToolbar) event.preventDefault()
        }}
      >
        <Button
          id="child-cancel"
          onKeyDown={event => {
            keyOrder.push('child')
            if (event.key === 'ArrowRight') event.preventDefault()
          }}
        >
          Child cancel
        </Button>
        <Button id="second">Second</Button>
        <Button id="third">Third</Button>
      </Toolbar>
      <Menubar
        aria-label="Handlers"
        onFocus={() => {
          focusOrder.push('menubar')
        }}
        onKeyDown={event => {
          if (event.key === 'ArrowRight') event.preventDefault()
        }}
      >
        <button id="menubar-one" role="menuitem" type="button">
          One
        </button>
        <button id="menubar-two" role="menuitem" type="button">
          Two
        </button>
      </Menubar>
    </>
  )

  const childCancel = getButton('child-cancel')
  const second = getButton('second')
  const third = getButton('third')

  focusElement(third)
  expect(focusOrder).toEqual(['toolbar'])
  expect(childCancel.tabIndex).toBe(-1)
  expect(second.tabIndex).toBe(-1)
  expect(third.tabIndex).toBe(0)

  focusElement(childCancel)
  expect(press(childCancel, 'ArrowRight').defaultPrevented).toBe(true)
  expect(keyOrder).toEqual(['child', 'toolbar'])
  expect(document.activeElement).toBe(childCancel)

  cancelToolbar = true
  focusElement(second)
  expect(press(second, 'ArrowRight').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(second)

  cancelToolbar = false
  second.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') event.preventDefault()
  })
  expect(press(second, 'ArrowLeft').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(second)

  for (const init of [{ isComposing: true }, { altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
    expect(press(second, 'ArrowRight', init).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(second)
  }

  for (const key of ['Escape', 'Tab', 'Enter', ' ']) {
    expect(press(second, key).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(second)
  }

  expect(press(second, 'ArrowRight').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(third)

  const menubarOne = getButton('menubar-one')
  const menubarTwo = getButton('menubar-two')

  focusElement(menubarTwo)
  expect(focusOrder.at(-1)).toBe('menubar')
  expect(menubarOne.tabIndex).toBe(-1)
  expect(menubarTwo.tabIndex).toBe(0)

  expect(press(menubarTwo, 'ArrowRight').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(menubarTwo)
  expect(press(menubarTwo, 'ArrowLeft').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(menubarOne)
})

test('disconnects MutationObserver and cleans up owned data-ui-bound on Toolbar and Menubar unmount', () => {
  const disconnectSpy = vi.spyOn(MutationObserver.prototype, 'disconnect')

  render(
    <>
      <Toolbar id="cleanup-toolbar">
        <Button id="toolbar-first-item">A</Button>
        <Button id="toolbar-second-item">B</Button>
      </Toolbar>
      <Menubar aria-label="Cleanup menu" id="cleanup-menubar">
        <button id="menubar-first-item" role="menuitem" type="button">
          File
        </button>
        <button id="menubar-second-item" role="menuitem" type="button">
          Edit
        </button>
      </Menubar>
    </>
  )

  const toolbar = getElement('cleanup-toolbar')
  const menubar = getElement('cleanup-menubar')

  expect(toolbar.dataset.uiBound).toBe('true')
  expect(menubar.dataset.uiBound).toBe('true')

  act(() => {
    root.unmount()
  })

  expect(disconnectSpy).toHaveBeenCalledTimes(2)
  expect(toolbar.dataset.uiBound).toBeUndefined()
  expect(menubar.dataset.uiBound).toBeUndefined()

  root = createRoot(container)
  render(
    <>
      <Toolbar data-ui-bound="true" id="existing-bound-toolbar">
        <Button id="existing-toolbar-item">First</Button>
      </Toolbar>
      <Menubar aria-label="Existing bound" data-ui-bound="true" id="existing-bound-menubar">
        <button id="existing-menubar-item" role="menuitem" type="button">
          File
        </button>
      </Menubar>
    </>
  )

  const existingToolbar = getElement('existing-bound-toolbar')
  const existingMenubar = getElement('existing-bound-menubar')

  expect(existingToolbar.dataset.uiBound).toBe('true')
  expect(existingMenubar.dataset.uiBound).toBe('true')

  act(() => {
    root.unmount()
  })

  expect(existingToolbar.dataset.uiBound).toBe('true')
  expect(existingMenubar.dataset.uiBound).toBe('true')
  root = createRoot(container)
})
