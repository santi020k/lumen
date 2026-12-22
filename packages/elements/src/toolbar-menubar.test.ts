// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenMenubarElement, LumenToolbarElement } from './index.js'

interface ToggleIntentRecord {
  bubbles: boolean
  cancelable: boolean
  detail: unknown
}

beforeAll(() => {
  defineLumenElements(['Toolbar', 'Menubar', 'Button', 'ButtonLink', 'Link', 'Toggle', 'ToggleGroup'])
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const flushMutations = async (): Promise<void> => {
  await Promise.resolve()
}

const pressKey = (target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  target.dispatchEvent(event)

  return event
}

const requireHtmlElement = (root: ParentNode, selector: string): HTMLElement => {
  const match = root.querySelector(selector)

  if (!(match instanceof HTMLElement)) throw new Error(`Expected HTMLElement matching ${selector}`)

  return match
}

const requireFieldSet = (root: ParentNode, selector: string): HTMLFieldSetElement => {
  const match = root.querySelector(selector)

  if (!(match instanceof HTMLFieldSetElement)) throw new Error(`Expected HTMLFieldSetElement matching ${selector}`)

  return match
}

const recordIntents = (target: EventTarget): ToggleIntentRecord[] => {
  const intents: ToggleIntentRecord[] = []

  target.addEventListener('ui:toggle-intent', event => {
    if (event instanceof CustomEvent) {
      const detail: unknown = event.detail

      intents.push({ bubbles: event.bubbles, cancelable: event.cancelable, detail })
    }
  })

  return intents
}

test('sets roving tabindex on lumen-toolbar for buttons, toggles, links, and roles while skipping wrappers', () => {
  document.body.innerHTML = `
    <lumen-toolbar id="toolbar">
      <lumen-button id="lumen-btn">
        Save
        <a id="nested-btn-link" href="#help">Help</a>
        <button id="nested-btn-child" type="button">More</button>
      </lumen-button>
      <button id="native-btn" type="button">Export</button>
      <lumen-toggle id="toggle-item">
        Bold
        <a id="nested-toggle-link" href="#format">Format</a>
      </lumen-toggle>
      <lumen-link id="link-wrap"><a id="wrapped-link" href="#docs">Docs</a></lumen-link>
      <lumen-button-link id="button-link-wrap">
        <a id="wrapped-button-link" href="#guide">Guide</a>
      </lumen-button-link>
      <a id="plain-anchor">Plain</a>
      <a id="direct-link" href="#share">Share</a>
      <span id="role-button" role="button">Print</span>
      <span id="role-menuitem" role="menuitem">History</span>
    </lumen-toolbar>
  `

  const toolbar = requireHtmlElement(document, '#toolbar')
  const lumenBtn = requireHtmlElement(document, '#lumen-btn')
  const nestedBtnLink = requireHtmlElement(document, '#nested-btn-link')
  const nestedBtnChild = requireHtmlElement(document, '#nested-btn-child')
  const nativeBtn = requireHtmlElement(document, '#native-btn')
  const toggleItem = requireHtmlElement(document, '#toggle-item')
  const nestedToggleLink = requireHtmlElement(document, '#nested-toggle-link')
  const linkWrap = requireHtmlElement(document, '#link-wrap')
  const wrappedLink = requireHtmlElement(document, '#wrapped-link')
  const buttonLinkWrap = requireHtmlElement(document, '#button-link-wrap')
  const wrappedButtonLink = requireHtmlElement(document, '#wrapped-button-link')
  const plainAnchor = requireHtmlElement(document, '#plain-anchor')
  const directLink = requireHtmlElement(document, '#direct-link')
  const roleButton = requireHtmlElement(document, '#role-button')
  const roleMenuItem = requireHtmlElement(document, '#role-menuitem')

  expect(toolbar).toBeInstanceOf(LumenToolbarElement)
  expect(toolbar.classList.contains('ui-toolbar')).toBe(true)
  expect(toolbar.classList.contains('ui-toolbar--vertical')).toBe(false)
  expect(toolbar.getAttribute('aria-label')).toBe('Toolbar')
  expect(toolbar.getAttribute('orientation')).toBe('horizontal')
  expect(toolbar.getAttribute('role')).toBe('toolbar')
  expect(toolbar.hasAttribute('data-ui-toolbar')).toBe(true)
  expect(toolbar.dataset.uiBound).toBe('true')

  expect(lumenBtn.tabIndex).toBe(0)
  expect(nativeBtn.tabIndex).toBe(-1)
  expect(toggleItem.tabIndex).toBe(-1)
  expect(wrappedLink.tabIndex).toBe(-1)
  expect(wrappedButtonLink.tabIndex).toBe(-1)
  expect(directLink.tabIndex).toBe(-1)
  expect(roleButton.tabIndex).toBe(-1)
  expect(roleMenuItem.tabIndex).toBe(-1)

  expect(nestedBtnLink.hasAttribute('tabindex')).toBe(false)
  expect(nestedBtnChild.hasAttribute('tabindex')).toBe(false)
  expect(nestedToggleLink.hasAttribute('tabindex')).toBe(false)
  expect(linkWrap.hasAttribute('tabindex')).toBe(false)
  expect(buttonLinkWrap.hasAttribute('tabindex')).toBe(false)
  expect(plainAnchor.hasAttribute('tabindex')).toBe(false)
})

test('preserves lumen-menubar classes and sets roving tabindex across menu items and controls', () => {
  document.body.innerHTML = `
    <lumen-menubar id="menubar" glass="subtle">
      <button id="file" role="menuitem" type="button">File</button>
      <lumen-button id="edit" role="menuitem">Edit</lumen-button>
      <a id="view" href="#view" role="menuitem">View</a>
      <lumen-toggle id="pin">Pin</lumen-toggle>
      <a id="plain-anchor">Plain</a>
    </lumen-menubar>
    <lumen-menubar id="strong-bar" glass="strong">
      <button id="strong-item" role="menuitem" type="button">Help</button>
    </lumen-menubar>
  `

  const menubar = requireHtmlElement(document, '#menubar')
  const file = requireHtmlElement(document, '#file')
  const edit = requireHtmlElement(document, '#edit')
  const view = requireHtmlElement(document, '#view')
  const pin = requireHtmlElement(document, '#pin')
  const plainAnchor = requireHtmlElement(document, '#plain-anchor')
  const strongBar = requireHtmlElement(document, '#strong-bar')
  const strongItem = requireHtmlElement(document, '#strong-item')

  expect(menubar).toBeInstanceOf(LumenMenubarElement)
  expect(menubar.classList.contains('ui-menubar')).toBe(true)
  expect(menubar.classList.contains('ui-menubar--glass')).toBe(true)
  expect(menubar.classList.contains('ui-glass-subtle')).toBe(true)
  expect(menubar.hasAttribute('data-ui-menubar')).toBe(true)
  expect(menubar.dataset.uiBound).toBe('true')

  expect(strongBar.classList.contains('ui-menubar--glass')).toBe(true)
  expect(strongBar.classList.contains('ui-glass-strong')).toBe(true)
  expect(strongItem.tabIndex).toBe(0)

  expect(file.tabIndex).toBe(0)
  expect(edit.tabIndex).toBe(-1)
  expect(edit.getAttribute('role')).toBe('menuitem')
  expect(view.tabIndex).toBe(-1)
  expect(pin.tabIndex).toBe(-1)
  expect(plainAnchor.hasAttribute('tabindex')).toBe(false)
})

test('lumen-toolbar roves focus without mutating state or emitting activation events', () => {
  document.body.innerHTML = `
    <lumen-toolbar id="toolbar">
      <lumen-button id="save">Save</lumen-button>
      <lumen-toggle id="bold" pressed="true">Bold</lumen-toggle>
      <button id="menu" type="button" aria-expanded="false">More</button>
      <a id="docs" href="#docs">Docs</a>
    </lumen-toolbar>
  `

  const toolbar = requireHtmlElement(document, '#toolbar')
  const save = requireHtmlElement(document, '#save')
  const bold = requireHtmlElement(document, '#bold')
  const menu = requireHtmlElement(document, '#menu')
  const docs = requireHtmlElement(document, '#docs')
  const allItems = [save, bold, menu, docs]

  const onClick = vi.fn()
  const onChange = vi.fn()
  const onInput = vi.fn()
  const intents = recordIntents(toolbar)

  toolbar.addEventListener('click', onClick)
  toolbar.addEventListener('change', onChange)
  toolbar.addEventListener('input', onInput)

  save.focus()

  const steps: readonly (readonly [string, HTMLElement])[] = [
    ['ArrowRight', bold],
    ['ArrowDown', menu],
    ['ArrowRight', docs],
    ['ArrowRight', save],
    ['ArrowLeft', docs],
    ['ArrowUp', menu],
    ['End', docs],
    ['Home', save]
  ]

  let current = save

  for (const [key, expected] of steps) {
    const event = pressKey(current, key)

    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(expected)

    for (const sibling of allItems) {
      expect(sibling.tabIndex).toBe(sibling === expected ? 0 : -1)
    }

    current = expected
  }

  expect(bold.getAttribute('aria-pressed')).toBe('true')
  expect(bold.getAttribute('pressed')).toBe('true')
  expect(menu.getAttribute('aria-expanded')).toBe('false')
  expect(onClick).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
  expect(onInput).not.toHaveBeenCalled()
  expect(intents).toEqual([])

  bold.click()
  expect(bold.getAttribute('aria-pressed')).toBe('false')
  expect(pressKey(bold, 'Enter').defaultPrevented).toBe(true)
  expect(bold.getAttribute('aria-pressed')).toBe('true')
  expect(pressKey(bold, ' ').defaultPrevented).toBe(true)
  expect(bold.getAttribute('aria-pressed')).toBe('false')
  expect(intents).toHaveLength(3)

  save.click()
  expect(onClick).toHaveBeenCalledTimes(4)
})

test('lumen-menubar roves focus across menu items without mutating expanded or pressed state', () => {
  document.body.innerHTML = `
    <lumen-menubar id="menubar">
      <button id="file" role="menuitem" aria-expanded="false" type="button">File</button>
      <lumen-button id="edit" role="menuitem">Edit</lumen-button>
      <a id="view" href="#view" role="menuitem">View</a>
      <lumen-toggle id="wrap" pressed="true">Wrap</lumen-toggle>
    </lumen-menubar>
  `

  const menubar = requireHtmlElement(document, '#menubar')
  const file = requireHtmlElement(document, '#file')
  const edit = requireHtmlElement(document, '#edit')
  const view = requireHtmlElement(document, '#view')
  const wrap = requireHtmlElement(document, '#wrap')
  const allItems = [file, edit, view, wrap]

  const onClick = vi.fn()
  const onChange = vi.fn()
  const onInput = vi.fn()
  const intents = recordIntents(menubar)

  menubar.addEventListener('click', onClick)
  menubar.addEventListener('change', onChange)
  menubar.addEventListener('input', onInput)

  file.focus()

  const steps: readonly (readonly [string, HTMLElement])[] = [
    ['ArrowRight', edit],
    ['ArrowDown', view],
    ['ArrowRight', wrap],
    ['ArrowRight', file],
    ['ArrowLeft', wrap],
    ['ArrowUp', view],
    ['Home', file],
    ['End', wrap]
  ]

  let current = file

  for (const [key, expected] of steps) {
    const event = pressKey(current, key)

    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(expected)

    for (const sibling of allItems) {
      expect(sibling.tabIndex).toBe(sibling === expected ? 0 : -1)
    }

    current = expected
  }

  expect(file.getAttribute('aria-expanded')).toBe('false')
  expect(wrap.getAttribute('aria-pressed')).toBe('true')
  expect(wrap.getAttribute('pressed')).toBe('true')
  expect(onClick).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
  expect(onInput).not.toHaveBeenCalled()
  expect(intents).toEqual([])
})

test('lumen-toolbar orientation="vertical" retains class and attributes while roving focus cleanly', () => {
  document.body.innerHTML = `
    <lumen-toolbar id="toolbar" orientation="vertical">
      <button id="first" type="button">Cut</button>
      <button id="second" type="button">Copy</button>
      <button id="third" type="button">Paste</button>
    </lumen-toolbar>
  `

  const toolbar = requireHtmlElement(document, '#toolbar')
  const first = requireHtmlElement(document, '#first')
  const second = requireHtmlElement(document, '#second')
  const third = requireHtmlElement(document, '#third')

  expect(toolbar.classList.contains('ui-toolbar')).toBe(true)
  expect(toolbar.classList.contains('ui-toolbar--vertical')).toBe(true)
  expect(toolbar.getAttribute('orientation')).toBe('vertical')
  expect(toolbar.getAttribute('role')).toBe('toolbar')
  expect(toolbar.getAttribute('aria-label')).toBe('Toolbar')

  first.focus()
  pressKey(first, 'ArrowDown')
  expect(document.activeElement).toBe(second)
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)

  pressKey(second, 'ArrowDown')
  expect(document.activeElement).toBe(third)

  pressKey(third, 'ArrowDown')
  expect(document.activeElement).toBe(first)

  pressKey(first, 'ArrowUp')
  expect(document.activeElement).toBe(third)

  pressKey(third, 'Home')
  expect(document.activeElement).toBe(first)

  pressKey(first, 'End')
  expect(document.activeElement).toBe(third)

  toolbar.setAttribute('orientation', 'horizontal')
  expect(toolbar.classList.contains('ui-toolbar--vertical')).toBe(false)
})

test('keeps aria-disabled items focusable in lumen-menubar and lumen-toolbar while preferring enabled stops', () => {
  document.body.innerHTML = `
    <lumen-menubar id="menubar">
      <button id="file" role="menuitem" type="button">File</button>
      <button id="edit" role="menuitem" aria-disabled="true" type="button">Edit</button>
      <button id="view" role="menuitem" type="button">View</button>
    </lumen-menubar>
    <lumen-toolbar id="toolbar-mixed">
      <lumen-toggle id="toolbar-soft" aria-disabled="true">Soft</lumen-toggle>
      <button id="toolbar-enabled" type="button">Enabled</button>
      <span id="toolbar-soft-menu" role="menuitem" aria-disabled="true">Unavailable</span>
    </lumen-toolbar>
    <lumen-menubar id="menubar-all-soft">
      <lumen-toggle id="all-soft-1" aria-disabled="true">One</lumen-toggle>
      <span id="all-soft-2" role="menuitem" aria-disabled="true">Two</span>
    </lumen-menubar>
    <lumen-toggle id="standalone-soft" aria-disabled="true">Standalone</lumen-toggle>
  `

  const file = requireHtmlElement(document, '#file')
  const edit = requireHtmlElement(document, '#edit')
  const view = requireHtmlElement(document, '#view')
  const toolbarMixed = requireHtmlElement(document, '#toolbar-mixed')
  const toolbarSoft = requireHtmlElement(document, '#toolbar-soft')
  const toolbarEnabled = requireHtmlElement(document, '#toolbar-enabled')
  const toolbarSoftMenu = requireHtmlElement(document, '#toolbar-soft-menu')
  const allSoft1 = requireHtmlElement(document, '#all-soft-1')
  const allSoft2 = requireHtmlElement(document, '#all-soft-2')
  const standaloneSoft = requireHtmlElement(document, '#standalone-soft')
  const intents = recordIntents(toolbarMixed)

  file.focus()
  pressKey(file, 'ArrowRight')
  expect(document.activeElement).toBe(edit)
  expect(edit.tabIndex).toBe(0)

  pressKey(edit, 'ArrowRight')
  expect(document.activeElement).toBe(view)
  expect(view.tabIndex).toBe(0)

  expect(toolbarSoft.tabIndex).toBe(-1)
  expect(toolbarEnabled.tabIndex).toBe(0)
  expect(toolbarSoftMenu.tabIndex).toBe(-1)
  expect(standaloneSoft.tabIndex).toBe(-1)

  toolbarEnabled.focus()
  pressKey(toolbarEnabled, 'ArrowLeft')
  expect(document.activeElement).toBe(toolbarSoft)
  expect(toolbarSoft.tabIndex).toBe(0)

  toolbarSoft.click()
  expect(pressKey(toolbarSoft, 'Enter').defaultPrevented).toBe(false)
  expect(pressKey(toolbarSoft, ' ').defaultPrevented).toBe(false)
  expect(toolbarSoft.getAttribute('aria-pressed')).toBe('false')
  expect(intents).toEqual([])

  pressKey(toolbarSoft, 'ArrowLeft')
  expect(document.activeElement).toBe(toolbarSoftMenu)
  expect(toolbarSoftMenu.tabIndex).toBe(0)

  expect(allSoft1.tabIndex).toBe(0)
  expect(allSoft2.tabIndex).toBe(-1)

  allSoft1.focus()
  pressKey(allSoft1, 'ArrowRight')
  expect(document.activeElement).toBe(allSoft2)
  expect(allSoft2.tabIndex).toBe(0)
  expect(allSoft1.tabIndex).toBe(-1)
})

test('skips disabled, hidden, inert, and disabled fieldset items dynamically in toolbar and menubar', async () => {
  document.body.innerHTML = `
    <lumen-toolbar id="toolbar">
      <button id="blocked-start" disabled type="button">Unavailable</button>
      <lumen-button id="disabled-lumen-btn" disabled>Blocked</lumen-button>
      <button id="first" type="button">First</button>
      <span id="hidden-wrap" hidden><button id="hidden-btn" type="button">Hidden</button></span>
      <span id="inert-wrap" inert><lumen-toggle id="inert-toggle">Inert</lumen-toggle></span>
      <fieldset id="fieldset" disabled>
        <legend><button id="legend-btn" type="button">Legend</button></legend>
        <button id="inherited-btn" type="button">Inherited</button>
      </fieldset>
      <a id="last" href="#last">Last</a>
      <button id="blocked-end" disabled type="button">Unavailable end</button>
    </lumen-toolbar>
    <lumen-menubar id="custom-disabled-bar">
      <lumen-button id="custom-a" disabled>Alpha</lumen-button>
      <lumen-toggle id="custom-b" disabled>Beta</lumen-toggle>
    </lumen-menubar>
    <lumen-menubar id="native-disabled-bar">
      <fieldset id="native-fieldset" disabled>
        <span hidden><button id="native-hidden" role="menuitem" type="button">Hidden</button></span>
        <button id="native-first" role="menuitem" type="button">First</button>
        <button id="native-second" role="menuitem" type="button">Second</button>
      </fieldset>
    </lumen-menubar>
  `

  const blockedStart = requireHtmlElement(document, '#blocked-start')
  const disabledLumenBtn = requireHtmlElement(document, '#disabled-lumen-btn')
  const first = requireHtmlElement(document, '#first')
  const hiddenBtn = requireHtmlElement(document, '#hidden-btn')
  const inertToggle = requireHtmlElement(document, '#inert-toggle')
  const fieldset = requireFieldSet(document, '#fieldset')
  const legendBtn = requireHtmlElement(document, '#legend-btn')
  const inheritedBtn = requireHtmlElement(document, '#inherited-btn')
  const last = requireHtmlElement(document, '#last')
  const blockedEnd = requireHtmlElement(document, '#blocked-end')
  const customA = requireHtmlElement(document, '#custom-a')
  const customB = requireHtmlElement(document, '#custom-b')
  const nativeFieldset = requireFieldSet(document, '#native-fieldset')
  const nativeHidden = requireHtmlElement(document, '#native-hidden')
  const nativeFirst = requireHtmlElement(document, '#native-first')
  const nativeSecond = requireHtmlElement(document, '#native-second')

  expect(blockedStart.tabIndex).toBe(-1)
  expect(disabledLumenBtn.tabIndex).toBe(-1)
  expect(first.tabIndex).toBe(0)
  expect(hiddenBtn.tabIndex).toBe(-1)
  expect(inertToggle.tabIndex).toBe(-1)
  expect(legendBtn.tabIndex).toBe(-1)
  expect(inheritedBtn.tabIndex).toBe(-1)
  expect(last.tabIndex).toBe(-1)
  expect(blockedEnd.tabIndex).toBe(-1)

  first.focus()
  pressKey(first, 'End')
  expect(document.activeElement).toBe(last)

  pressKey(last, 'ArrowRight')
  expect(document.activeElement).toBe(first)

  pressKey(first, 'ArrowRight')
  expect(document.activeElement).toBe(legendBtn)

  pressKey(legendBtn, 'ArrowRight')
  expect(document.activeElement).toBe(last)

  pressKey(last, 'Home')
  expect(document.activeElement).toBe(first)

  disabledLumenBtn.removeAttribute('disabled')
  fieldset.disabled = false
  await flushMutations()

  expect(first.tabIndex).toBe(0)
  expect(disabledLumenBtn.tabIndex).toBe(-1)

  pressKey(first, 'ArrowLeft')
  expect(document.activeElement).toBe(disabledLumenBtn)

  pressKey(disabledLumenBtn, 'ArrowRight')
  expect(document.activeElement).toBe(first)

  pressKey(first, 'ArrowRight')
  expect(document.activeElement).toBe(legendBtn)

  pressKey(legendBtn, 'ArrowRight')
  expect(document.activeElement).toBe(inheritedBtn)

  inheritedBtn.setAttribute('disabled', '')
  pressKey(inheritedBtn, 'ArrowLeft')
  expect(document.activeElement).toBe(legendBtn)

  legendBtn.hidden = true
  expect(pressKey(legendBtn, 'Home').defaultPrevented).toBe(false)

  expect(customA.tabIndex).toBe(-1)
  expect(customB.tabIndex).toBe(-1)
  expect(pressKey(customA, 'ArrowRight').defaultPrevented).toBe(false)

  customA.removeAttribute('disabled')
  await flushMutations()
  expect(customA.tabIndex).toBe(0)
  expect(customB.tabIndex).toBe(-1)

  expect(nativeHidden.tabIndex).toBe(-1)
  expect(nativeFirst.tabIndex).toBe(0)
  expect(nativeSecond.tabIndex).toBe(-1)
  expect(pressKey(nativeFirst, 'ArrowRight').defaultPrevented).toBe(false)

  nativeFieldset.disabled = false
  expect(nativeFirst.tabIndex).toBe(0)
  expect(nativeSecond.tabIndex).toBe(-1)

  nativeFirst.focus()
  pressKey(nativeFirst, 'End')
  expect(document.activeElement).toBe(nativeSecond)
})

test('reverses horizontal arrows under dir="rtl" while keeping vertical, Home, and End on toolbar and menubar', () => {
  document.body.innerHTML = `
    <lumen-toolbar id="toolbar" dir="rtl">
      <button id="toolbar-first" type="button">First</button>
      <button id="toolbar-blocked" disabled type="button">Blocked</button>
      <button id="toolbar-second" type="button">Second</button>
      <button id="toolbar-last" type="button">Last</button>
    </lumen-toolbar>
    <lumen-menubar id="menubar" dir="rtl">
      <button id="menubar-first" role="menuitem" type="button">File</button>
      <button id="menubar-blocked" role="menuitem" disabled type="button">Disabled</button>
      <button id="menubar-second" role="menuitem" type="button">Edit</button>
      <button id="menubar-last" role="menuitem" type="button">Help</button>
    </lumen-menubar>
  `

  const pairs: readonly (readonly [string, string, string])[] = [
    ['#toolbar-first', '#toolbar-second', '#toolbar-last'],
    ['#menubar-first', '#menubar-second', '#menubar-last']
  ]

  for (const [firstSelector, secondSelector, lastSelector] of pairs) {
    const first = requireHtmlElement(document, firstSelector)
    const second = requireHtmlElement(document, secondSelector)
    const last = requireHtmlElement(document, lastSelector)

    first.focus()

    pressKey(first, 'ArrowLeft')
    expect(document.activeElement).toBe(second)

    pressKey(second, 'ArrowLeft')
    expect(document.activeElement).toBe(last)

    pressKey(last, 'ArrowLeft')
    expect(document.activeElement).toBe(first)

    pressKey(first, 'ArrowRight')
    expect(document.activeElement).toBe(last)

    pressKey(last, 'ArrowUp')
    expect(document.activeElement).toBe(second)

    pressKey(second, 'ArrowDown')
    expect(document.activeElement).toBe(last)

    pressKey(last, 'Home')
    expect(document.activeElement).toBe(first)

    pressKey(first, 'End')
    expect(document.activeElement).toBe(last)
  }
})

test('isolates nested roving groups inside lumen-toolbar and lumen-menubar', () => {
  document.body.innerHTML = `
    <lumen-toolbar id="outer-toolbar">
      <button id="outer-1" type="button">Bold</button>
      <lumen-toggle-group id="inner-toggle-group">
        <lumen-toggle id="inner-1">Left</lumen-toggle>
        <lumen-toggle id="inner-2">Right</lumen-toggle>
      </lumen-toggle-group>
      <div data-ui-toggle-group>
        <button id="astro-inner" type="button">Justify</button>
      </div>
      <button id="outer-2" type="button">Italic</button>
    </lumen-toolbar>
    <lumen-menubar id="outer-menubar">
      <button id="menubar-outer-1" role="menuitem" type="button">File</button>
      <lumen-menubar id="inner-menubar">
        <button id="menubar-inner-1" role="menuitem" type="button">New</button>
        <button id="menubar-inner-2" role="menuitem" type="button">Open</button>
      </lumen-menubar>
      <div data-ui-toolbar>
        <button id="nested-data-toolbar-btn" type="button">Quick</button>
      </div>
      <button id="menubar-outer-2" role="menuitem" type="button">View</button>
    </lumen-menubar>
  `

  const outer1 = requireHtmlElement(document, '#outer-1')
  const outer2 = requireHtmlElement(document, '#outer-2')
  const inner1 = requireHtmlElement(document, '#inner-1')
  const inner2 = requireHtmlElement(document, '#inner-2')
  const astroInner = requireHtmlElement(document, '#astro-inner')
  const menubarOuter1 = requireHtmlElement(document, '#menubar-outer-1')
  const menubarOuter2 = requireHtmlElement(document, '#menubar-outer-2')
  const menubarInner1 = requireHtmlElement(document, '#menubar-inner-1')
  const menubarInner2 = requireHtmlElement(document, '#menubar-inner-2')
  const nestedDataToolbarBtn = requireHtmlElement(document, '#nested-data-toolbar-btn')

  expect(astroInner.hasAttribute('tabindex')).toBe(false)
  expect(nestedDataToolbarBtn.hasAttribute('tabindex')).toBe(false)

  outer1.focus()
  pressKey(outer1, 'ArrowRight')
  expect(document.activeElement).toBe(outer2)
  expect(inner1.tabIndex).toBe(0)
  expect(inner2.tabIndex).toBe(-1)

  inner1.focus()
  expect(outer2.tabIndex).toBe(0)
  pressKey(inner1, 'ArrowRight')
  expect(document.activeElement).toBe(inner2)
  expect(outer2.tabIndex).toBe(0)

  astroInner.focus()
  expect(pressKey(astroInner, 'ArrowRight').defaultPrevented).toBe(false)

  menubarOuter1.focus()
  pressKey(menubarOuter1, 'ArrowRight')
  expect(document.activeElement).toBe(menubarOuter2)
  expect(menubarInner1.tabIndex).toBe(0)
  expect(menubarInner2.tabIndex).toBe(-1)

  menubarInner1.focus()
  pressKey(menubarInner1, 'ArrowRight')
  expect(document.activeElement).toBe(menubarInner2)
  expect(menubarOuter2.tabIndex).toBe(0)

  nestedDataToolbarBtn.focus()
  expect(pressKey(nestedDataToolbarBtn, 'ArrowRight').defaultPrevented).toBe(false)
})

test('ignores foreign data-ui-owner roots, ancestors, and descendants on toolbar and menubar', () => {
  document.body.innerHTML = `
    <lumen-toolbar id="toolbar">
      <button id="toolbar-one" type="button">One</button>
      <span data-ui-owner="react"><button id="toolbar-foreign-child" type="button">Foreign</button></span>
      <button id="toolbar-two" type="button">Two</button>
    </lumen-toolbar>
    <lumen-toolbar id="toolbar-foreign-root" data-ui-owner="react">
      <button id="toolbar-foreign-root-btn" type="button">External</button>
    </lumen-toolbar>
    <div data-ui-owner="react">
      <lumen-toolbar id="toolbar-foreign-ancestor">
        <button id="toolbar-foreign-ancestor-btn" type="button">Inherited</button>
      </lumen-toolbar>
    </div>
    <lumen-menubar id="menubar">
      <button id="menubar-one" role="menuitem" type="button">File</button>
      <span data-ui-owner="react">
        <button id="menubar-foreign-child" role="menuitem" type="button">Foreign</button>
      </span>
      <button id="menubar-two" role="menuitem" type="button">View</button>
    </lumen-menubar>
    <lumen-menubar id="menubar-foreign-root" data-ui-owner="react">
      <button id="menubar-foreign-root-btn" role="menuitem" type="button">External</button>
    </lumen-menubar>
    <div data-ui-owner="react">
      <lumen-menubar id="menubar-foreign-ancestor">
        <button id="menubar-foreign-ancestor-btn" role="menuitem" type="button">Inherited</button>
      </lumen-menubar>
    </div>
  `

  const groups: readonly (readonly [string, string, string, string, string, string, string])[] = [
    [
      '#toolbar-one',
      '#toolbar-two',
      '#toolbar-foreign-child',
      '#toolbar-foreign-root',
      '#toolbar-foreign-root-btn',
      '#toolbar-foreign-ancestor',
      '#toolbar-foreign-ancestor-btn'
    ],
    [
      '#menubar-one',
      '#menubar-two',
      '#menubar-foreign-child',
      '#menubar-foreign-root',
      '#menubar-foreign-root-btn',
      '#menubar-foreign-ancestor',
      '#menubar-foreign-ancestor-btn'
    ]
  ]

  for (const [
    firstSelector,
    secondSelector,
    foreignChildSelector,
    foreignRootSelector,
    foreignRootBtnSelector,
    foreignAncestorSelector,
    foreignAncestorBtnSelector
  ] of groups) {
    const first = requireHtmlElement(document, firstSelector)
    const second = requireHtmlElement(document, secondSelector)
    const foreignChild = requireHtmlElement(document, foreignChildSelector)
    const foreignRoot = requireHtmlElement(document, foreignRootSelector)
    const foreignRootBtn = requireHtmlElement(document, foreignRootBtnSelector)
    const foreignAncestor = requireHtmlElement(document, foreignAncestorSelector)
    const foreignAncestorBtn = requireHtmlElement(document, foreignAncestorBtnSelector)

    expect(foreignRoot.dataset.uiBound).toBeUndefined()
    expect(foreignAncestor.dataset.uiBound).toBeUndefined()
    expect(foreignRootBtn.hasAttribute('tabindex')).toBe(false)
    expect(foreignAncestorBtn.hasAttribute('tabindex')).toBe(false)
    expect(foreignChild.hasAttribute('tabindex')).toBe(false)

    first.focus()
    pressKey(first, 'ArrowRight')
    expect(document.activeElement).toBe(second)

    foreignChild.focus()
    expect(pressKey(foreignChild, 'ArrowRight').defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(foreignChild)

    foreignRootBtn.focus()
    expect(pressKey(foreignRootBtn, 'ArrowRight').defaultPrevented).toBe(false)

    foreignAncestorBtn.focus()
    expect(pressKey(foreignAncestorBtn, 'ArrowRight').defaultPrevented).toBe(false)
  }
})

test('syncs focusin and honors defaultPrevented, modifiers, composition, non-roving, and nested keys', () => {
  document.body.innerHTML = `
    <lumen-toolbar id="toolbar">
      <lumen-button id="first">
        First
        <input id="nested-input" type="text">
        <button id="nested-button" type="button">Menu</button>
        <div id="nested-editable" contenteditable="true" tabindex="0">Edit</div>
      </lumen-button>
      <button id="second" type="button">Second</button>
    </lumen-toolbar>
    <lumen-menubar id="menubar">
      <button id="menubar-first" role="menuitem" type="button">File</button>
      <button id="menubar-second" role="menuitem" type="button">Edit</button>
    </lumen-menubar>
  `

  const toolbar = requireHtmlElement(document, '#toolbar')
  const first = requireHtmlElement(document, '#first')
  const second = requireHtmlElement(document, '#second')
  const nestedInput = requireHtmlElement(document, '#nested-input')
  const nestedButton = requireHtmlElement(document, '#nested-button')
  const nestedEditable = requireHtmlElement(document, '#nested-editable')
  const menubar = requireHtmlElement(document, '#menubar')
  const menubarFirst = requireHtmlElement(document, '#menubar-first')
  const menubarSecond = requireHtmlElement(document, '#menubar-second')

  second.focus()
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)

  nestedInput.focus()
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)

  nestedButton.focus()
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)

  first.focus()
  expect(first.tabIndex).toBe(0)
  expect(second.tabIndex).toBe(-1)

  first.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  pressKey(first, 'ArrowRight')
  expect(document.activeElement).toBe(first)

  toolbar.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  pressKey(first, 'ArrowRight')
  expect(document.activeElement).toBe(first)

  menubar.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  menubarFirst.focus()
  pressKey(menubarFirst, 'ArrowRight')
  expect(document.activeElement).toBe(menubarFirst)
  expect(menubarSecond.tabIndex).toBe(-1)

  const ignoredModifiers: readonly KeyboardEventInit[] = [
    { isComposing: true },
    { altKey: true },
    { ctrlKey: true },
    { metaKey: true }
  ]

  for (const init of ignoredModifiers) {
    expect(pressKey(menubarFirst, 'ArrowRight', init).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(menubarFirst)
  }

  for (const key of ['Escape', 'Tab', 'Enter', ' ']) {
    expect(pressKey(menubarFirst, key).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(menubarFirst)
  }

  for (const nested of [nestedInput, nestedButton, nestedEditable]) {
    nested.focus()
    expect(pressKey(nested, 'ArrowRight').defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(nested)
  }
})

test('supports ShadowRoot hosts, dynamic mutations, and disconnect/reconnect cleanup', async () => {
  const host = document.createElement('div')
  const shadow = host.attachShadow({ mode: 'open' })

  shadow.innerHTML = `
    <lumen-toolbar id="shadow-toolbar" dir="rtl">
      <lumen-button id="shadow-toolbar-1">One</lumen-button>
      <lumen-button id="shadow-toolbar-2">Two</lumen-button>
    </lumen-toolbar>
    <lumen-menubar id="shadow-menubar" dir="rtl">
      <button id="shadow-menubar-1" role="menuitem" type="button">File</button>
      <button id="shadow-menubar-2" role="menuitem" type="button">Edit</button>
    </lumen-menubar>
  `
  document.body.append(host)

  const shadowToolbar = requireHtmlElement(shadow, '#shadow-toolbar')
  const shadowToolbar1 = requireHtmlElement(shadow, '#shadow-toolbar-1')
  const shadowToolbar2 = requireHtmlElement(shadow, '#shadow-toolbar-2')
  const shadowMenubar1 = requireHtmlElement(shadow, '#shadow-menubar-1')
  const shadowMenubar2 = requireHtmlElement(shadow, '#shadow-menubar-2')

  expect(shadowToolbar1.tabIndex).toBe(0)
  expect(shadowToolbar2.tabIndex).toBe(-1)

  shadowToolbar1.focus()
  shadowToolbar.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  pressKey(shadowToolbar1, 'ArrowLeft')
  expect(shadow.activeElement).toBe(shadowToolbar1)

  pressKey(shadowToolbar1, 'ArrowLeft')
  expect(shadow.activeElement).toBe(shadowToolbar2)
  expect(shadowToolbar2.tabIndex).toBe(0)
  expect(shadowToolbar1.tabIndex).toBe(-1)

  shadowMenubar1.focus()
  pressKey(shadowMenubar1, 'ArrowLeft')
  expect(shadow.activeElement).toBe(shadowMenubar2)
  expect(shadowMenubar2.tabIndex).toBe(0)
  expect(shadowMenubar1.tabIndex).toBe(-1)

  document.body.innerHTML = `
    <lumen-toolbar id="empty-toolbar"></lumen-toolbar>
    <lumen-menubar id="dynamic-menubar">
      <button id="dynamic-1" role="menuitem" type="button">First</button>
      <button id="dynamic-2" role="menuitem" type="button">Second</button>
    </lumen-menubar>
    <lumen-toolbar id="authored-bound" data-ui-bound="true">
      <button id="authored-1" type="button">One</button>
    </lumen-toolbar>
    <lumen-menubar id="lifecycle">
      <button id="life-1" role="menuitem" type="button">One</button>
      <button id="life-2" role="menuitem" type="button">Two</button>
    </lumen-menubar>
  `

  const emptyToolbar = requireHtmlElement(document, '#empty-toolbar')
  const dynamicMenubar = requireHtmlElement(document, '#dynamic-menubar')
  const dynamic1 = requireHtmlElement(document, '#dynamic-1')
  const dynamic2 = requireHtmlElement(document, '#dynamic-2')
  const authoredBound = requireHtmlElement(document, '#authored-bound')
  const lifecycle = requireHtmlElement(document, '#lifecycle')
  const life1 = requireHtmlElement(document, '#life-1')
  const life2 = requireHtmlElement(document, '#life-2')

  const addedButton = document.createElement('lumen-button')

  addedButton.textContent = 'Created'
  emptyToolbar.append(addedButton)
  await flushMutations()
  expect(addedButton.tabIndex).toBe(0)

  const secondAddedButton = document.createElement('lumen-button')

  secondAddedButton.textContent = 'Second'
  emptyToolbar.append(secondAddedButton)
  await flushMutations()
  expect(addedButton.tabIndex).toBe(0)
  expect(secondAddedButton.tabIndex).toBe(-1)

  const prepended = document.createElement('button')

  prepended.setAttribute('role', 'menuitem')
  prepended.type = 'button'
  prepended.textContent = 'Prepended'
  dynamicMenubar.prepend(prepended)
  await flushMutations()
  expect(dynamic1.tabIndex).toBe(0)
  expect(prepended.tabIndex).toBe(-1)
  expect(dynamic2.tabIndex).toBe(-1)

  dynamic1.remove()
  await flushMutations()
  expect(prepended.tabIndex).toBe(0)
  expect(dynamic2.tabIndex).toBe(-1)

  authoredBound.remove()
  expect(authoredBound.dataset.uiBound).toBe('true')

  expect(lifecycle.dataset.uiBound).toBe('true')
  lifecycle.remove()
  expect(lifecycle.dataset.uiBound).toBeUndefined()
  expect(pressKey(life1, 'ArrowRight').defaultPrevented).toBe(false)

  for (let i = 0; i < 3; i += 1) {
    document.body.append(lifecycle)
    lifecycle.remove()
  }

  document.body.append(lifecycle)
  expect(lifecycle.dataset.uiBound).toBe('true')

  const focusSpy = vi.spyOn(life2, 'focus')

  life1.focus()
  pressKey(life1, 'ArrowRight')
  expect(document.activeElement).toBe(life2)
  expect(focusSpy).toHaveBeenCalledTimes(1)
})
