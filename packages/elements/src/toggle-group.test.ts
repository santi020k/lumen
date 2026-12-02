// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenToggleGroupElement } from './index.js'

interface ToggleIntentRecord {
  bubbles: boolean
  cancelable: boolean
  detail: unknown
}

beforeAll(() => {
  defineLumenElements()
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

test('sets roving tabindex on connect for lumen-toggle and mixed items while excluding nested descendants', () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="group">
      <lumen-toggle id="first">
        Bold
        <a id="nested-link" href="#help">Help</a>
        <button id="nested-button" type="button">Menu</button>
      </lumen-toggle>
      <button id="native-toggle" data-ui-toggle type="button">Italic</button>
      <a id="plain-anchor">Plain</a>
      <a id="link-item" href="#underline">Underline</a>
      <span id="role-button" role="button">Strike</span>
      <span id="role-menuitem" role="menuitem">Code</span>
    </lumen-toggle-group>
  `

  const group = requireHtmlElement(document, '#group')
  const first = requireHtmlElement(document, '#first')
  const nestedLink = requireHtmlElement(document, '#nested-link')
  const nestedButton = requireHtmlElement(document, '#nested-button')
  const nativeToggle = requireHtmlElement(document, '#native-toggle')
  const plainAnchor = requireHtmlElement(document, '#plain-anchor')
  const linkItem = requireHtmlElement(document, '#link-item')
  const roleButton = requireHtmlElement(document, '#role-button')
  const roleMenuItem = requireHtmlElement(document, '#role-menuitem')

  expect(group).toBeInstanceOf(LumenToggleGroupElement)
  expect(group.classList.contains('ui-toggle-group')).toBe(true)
  expect(group.hasAttribute('data-ui-toggle-group')).toBe(true)
  expect(group.dataset.uiBound).toBe('true')

  expect(first.tabIndex).toBe(0)
  expect(nativeToggle.tabIndex).toBe(-1)
  expect(linkItem.tabIndex).toBe(-1)
  expect(roleButton.tabIndex).toBe(-1)
  expect(roleMenuItem.tabIndex).toBe(-1)

  expect(nestedLink.hasAttribute('tabindex')).toBe(false)
  expect(nestedButton.hasAttribute('tabindex')).toBe(false)
  expect(plainAnchor.hasAttribute('tabindex')).toBe(false)
})

test('roves focus with arrow, Home, and End keys without mutating pressed state or emitting activation events', () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="group">
      <lumen-toggle id="bold" pressed="true">Bold</lumen-toggle>
      <lumen-toggle id="italic">Italic</lumen-toggle>
      <lumen-toggle id="underline">Underline</lumen-toggle>
    </lumen-toggle-group>
  `

  const group = requireHtmlElement(document, '#group')
  const bold = requireHtmlElement(document, '#bold')
  const italic = requireHtmlElement(document, '#italic')
  const underline = requireHtmlElement(document, '#underline')

  const onClick = vi.fn()
  const onChange = vi.fn()
  const onInput = vi.fn()
  const intents = recordIntents(group)

  group.addEventListener('click', onClick)
  group.addEventListener('change', onChange)
  group.addEventListener('input', onInput)

  bold.focus()

  const steps: readonly (readonly [string, HTMLElement])[] = [
    ['ArrowRight', italic],
    ['ArrowDown', underline],
    ['ArrowRight', bold],
    ['ArrowLeft', underline],
    ['ArrowUp', italic],
    ['End', underline],
    ['Home', bold]
  ]

  let current = bold

  for (const [key, expected] of steps) {
    const event = pressKey(current, key)

    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(expected)
    for (const sibling of [bold, italic, underline]) {
      expect(sibling.tabIndex).toBe(sibling === expected ? 0 : -1)
    }

    current = expected
  }

  expect(bold.getAttribute('aria-pressed')).toBe('true')
  expect(bold.getAttribute('pressed')).toBe('true')
  expect(italic.getAttribute('aria-pressed')).toBe('false')
  expect(underline.getAttribute('aria-pressed')).toBe('false')
  expect(onClick).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
  expect(onInput).not.toHaveBeenCalled()
  expect(intents).toEqual([])
})

test('preserves individual toggle activation, cancellation, and controlled state inside lumen-toggle-group', () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="group">
      <lumen-toggle id="free">Bold</lumen-toggle>
      <lumen-toggle id="controlled" controlled>Italic</lumen-toggle>
      <lumen-toggle id="data-controlled" data-ui-controlled>Underline</lumen-toggle>
      <button id="native-toggle" data-ui-toggle type="button">Strike</button>
    </lumen-toggle-group>
  `

  const group = requireHtmlElement(document, '#group')
  const free = requireHtmlElement(document, '#free')
  const controlled = requireHtmlElement(document, '#controlled')
  const dataControlled = requireHtmlElement(document, '#data-controlled')
  const nativeToggle = requireHtmlElement(document, '#native-toggle')
  const intents = recordIntents(group)
  const nativeClick = vi.fn()

  nativeToggle.addEventListener('click', nativeClick)

  free.click()
  expect(free.getAttribute('aria-pressed')).toBe('true')

  expect(pressKey(free, 'Enter').defaultPrevented).toBe(true)
  expect(free.getAttribute('aria-pressed')).toBe('false')

  expect(pressKey(free, ' ').defaultPrevented).toBe(true)
  expect(free.getAttribute('aria-pressed')).toBe('true')

  group.addEventListener(
    'ui:toggle-intent',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  free.click()
  expect(free.getAttribute('aria-pressed')).toBe('true')

  free.addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  free.click()
  expect(free.getAttribute('aria-pressed')).toBe('true')

  controlled.click()
  expect(controlled.getAttribute('aria-pressed')).toBe('false')

  pressKey(dataControlled, ' ')
  expect(dataControlled.getAttribute('aria-pressed')).toBe('false')

  nativeToggle.click()
  expect(nativeClick).toHaveBeenCalledTimes(1)

  expect(intents).toHaveLength(6)
})

test('reverses horizontal arrow keys under dir="rtl" while keeping vertical, Home, and End semantics', () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="group" dir="rtl">
      <lumen-toggle id="first">First</lumen-toggle>
      <lumen-toggle id="blocked" disabled>Blocked</lumen-toggle>
      <lumen-toggle id="second">Second</lumen-toggle>
      <lumen-toggle id="last">Last</lumen-toggle>
    </lumen-toggle-group>
  `

  const first = requireHtmlElement(document, '#first')
  const second = requireHtmlElement(document, '#second')
  const last = requireHtmlElement(document, '#last')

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
})

test('skips disabled toggles, buttons, hidden, inert, and disabled fieldset items dynamically', async () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="group">
      <lumen-toggle id="disabled-toggle" disabled>Disabled</lumen-toggle>
      <lumen-toggle id="first">First</lumen-toggle>
      <button id="disabled-button" disabled type="button">Blocked button</button>
      <span id="hidden-wrap" hidden><lumen-toggle id="hidden-toggle">Hidden</lumen-toggle></span>
      <span id="inert-wrap" inert><button id="inert-button" type="button">Inert</button></span>
      <fieldset id="fieldset" disabled>
        <legend><button id="legend-button" type="button">Legend</button></legend>
        <button id="fieldset-button" type="button">Inherited</button>
      </fieldset>
    </lumen-toggle-group>
  `

  const disabledToggle = requireHtmlElement(document, '#disabled-toggle')
  const first = requireHtmlElement(document, '#first')
  const disabledButton = requireHtmlElement(document, '#disabled-button')
  const hiddenToggle = requireHtmlElement(document, '#hidden-toggle')
  const inertButton = requireHtmlElement(document, '#inert-button')
  const fieldset = requireFieldSet(document, '#fieldset')
  const legendButton = requireHtmlElement(document, '#legend-button')
  const fieldsetButton = requireHtmlElement(document, '#fieldset-button')

  expect(disabledToggle.tabIndex).toBe(-1)
  expect(first.tabIndex).toBe(0)
  expect(disabledButton.tabIndex).toBe(-1)
  expect(hiddenToggle.tabIndex).toBe(-1)
  expect(inertButton.tabIndex).toBe(-1)
  expect(legendButton.tabIndex).toBe(-1)
  expect(fieldsetButton.tabIndex).toBe(-1)

  first.focus()
  pressKey(first, 'ArrowRight')
  expect(document.activeElement).toBe(legendButton)
  expect(legendButton.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)

  pressKey(legendButton, 'ArrowRight')
  expect(document.activeElement).toBe(first)

  // Re-enabling an item makes it reachable without stealing tabindex="0" from the active sibling.
  disabledToggle.removeAttribute('disabled')
  fieldset.disabled = false
  await flushMutations()

  expect(first.tabIndex).toBe(0)
  expect(disabledToggle.tabIndex).toBe(-1)

  pressKey(first, 'ArrowLeft')
  expect(document.activeElement).toBe(disabledToggle)

  pressKey(disabledToggle, 'End')
  expect(document.activeElement).toBe(fieldsetButton)

  // Dynamically disabling a focused item still permits leaving it via roving arrows.
  fieldsetButton.setAttribute('disabled', '')
  pressKey(fieldsetButton, 'ArrowLeft')
  expect(document.activeElement).toBe(legendButton)

  // Hiding the currently focused item stops roving without calling preventDefault().
  legendButton.hidden = true
  expect(pressKey(legendButton, 'Home').defaultPrevented).toBe(false)
})

test('keeps all-disabled toggles out of tab order until re-enabled and preserves fieldset entry point', async () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="custom-group">
      <lumen-toggle id="custom-a" disabled>Alpha</lumen-toggle>
      <lumen-toggle id="custom-b" disabled>Beta</lumen-toggle>
    </lumen-toggle-group>
    <lumen-toggle-group id="native-group">
      <fieldset id="native-fieldset" disabled>
        <span hidden><button id="native-hidden" type="button">Hidden</button></span>
        <button id="native-first" type="button">First</button>
        <button id="native-second" type="button">Second</button>
      </fieldset>
    </lumen-toggle-group>
  `

  const customA = requireHtmlElement(document, '#custom-a')
  const customB = requireHtmlElement(document, '#custom-b')
  const nativeFieldset = requireFieldSet(document, '#native-fieldset')
  const nativeHidden = requireHtmlElement(document, '#native-hidden')
  const nativeFirst = requireHtmlElement(document, '#native-first')
  const nativeSecond = requireHtmlElement(document, '#native-second')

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

test('keeps aria-disabled items in roving focus order while blocking activation and preferring enabled items', () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="mixed">
      <lumen-toggle id="soft-disabled" aria-disabled="true">Soft</lumen-toggle>
      <lumen-toggle id="enabled">Enabled</lumen-toggle>
      <span id="soft-menuitem" role="menuitem" aria-disabled="true">Menu</span>
    </lumen-toggle-group>
    <lumen-toggle-group id="all-soft">
      <lumen-toggle id="all-soft-1" aria-disabled="true">One</lumen-toggle>
      <lumen-toggle id="all-soft-2" aria-disabled="true">Two</lumen-toggle>
    </lumen-toggle-group>
  `

  const mixed = requireHtmlElement(document, '#mixed')
  const softDisabled = requireHtmlElement(document, '#soft-disabled')
  const enabled = requireHtmlElement(document, '#enabled')
  const softMenuItem = requireHtmlElement(document, '#soft-menuitem')
  const allSoft1 = requireHtmlElement(document, '#all-soft-1')
  const allSoft2 = requireHtmlElement(document, '#all-soft-2')
  const intents = recordIntents(mixed)

  expect(softDisabled.tabIndex).toBe(-1)
  expect(enabled.tabIndex).toBe(0)
  expect(softMenuItem.tabIndex).toBe(-1)

  enabled.focus()
  pressKey(enabled, 'ArrowLeft')
  expect(document.activeElement).toBe(softDisabled)
  expect(softDisabled.tabIndex).toBe(0)

  softDisabled.click()
  expect(pressKey(softDisabled, 'Enter').defaultPrevented).toBe(false)
  expect(pressKey(softDisabled, ' ').defaultPrevented).toBe(false)
  expect(softDisabled.getAttribute('aria-pressed')).toBe('false')
  expect(intents).toEqual([])

  pressKey(softDisabled, 'ArrowLeft')
  expect(document.activeElement).toBe(softMenuItem)
  expect(softMenuItem.tabIndex).toBe(0)

  expect(allSoft1.tabIndex).toBe(0)
  expect(allSoft2.tabIndex).toBe(-1)

  allSoft1.focus()
  pressKey(allSoft1, 'ArrowRight')
  expect(document.activeElement).toBe(allSoft2)
  expect(allSoft2.tabIndex).toBe(0)
  expect(allSoft1.tabIndex).toBe(-1)
})

test('syncs roving tabindex on focusin and ignores focus inside nested interactive descendants', () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="group">
      <lumen-toggle id="first">
        First
        <input id="nested-input" type="text">
        <button id="nested-button" type="button">More</button>
      </lumen-toggle>
      <lumen-toggle id="second">Second</lumen-toggle>
    </lumen-toggle-group>
  `

  const first = requireHtmlElement(document, '#first')
  const second = requireHtmlElement(document, '#second')
  const nestedInput = requireHtmlElement(document, '#nested-input')
  const nestedButton = requireHtmlElement(document, '#nested-button')

  expect(first.tabIndex).toBe(0)
  expect(second.tabIndex).toBe(-1)

  second.focus()
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)

  nestedInput.focus()
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)

  nestedButton.focus()
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)
})

test('isolates nested roving groups and foreign data-ui-owner roots and descendants', () => {
  document.body.innerHTML = `
    <div data-ui-toolbar>
      <button id="toolbar-before" type="button">Before</button>
      <lumen-toggle-group id="outer-group">
        <lumen-toggle id="outer-1">Outer 1</lumen-toggle>
        <lumen-toggle-group id="inner-group">
          <lumen-toggle id="inner-1">Inner 1</lumen-toggle>
          <lumen-toggle id="inner-2">Inner 2</lumen-toggle>
        </lumen-toggle-group>
        <span data-ui-owner="react"><button id="foreign-child" type="button">Foreign child</button></span>
        <lumen-toggle id="outer-2">Outer 2</lumen-toggle>
      </lumen-toggle-group>
    </div>
    <lumen-toggle-group id="foreign-root" data-ui-owner="react">
      <button id="foreign-root-btn" type="button">External</button>
    </lumen-toggle-group>
    <div data-ui-owner="react">
      <lumen-toggle-group id="foreign-ancestor">
        <button id="foreign-ancestor-btn" type="button">Inherited external</button>
      </lumen-toggle-group>
    </div>
  `

  const outer1 = requireHtmlElement(document, '#outer-1')
  const outer2 = requireHtmlElement(document, '#outer-2')
  const inner1 = requireHtmlElement(document, '#inner-1')
  const inner2 = requireHtmlElement(document, '#inner-2')
  const foreignChild = requireHtmlElement(document, '#foreign-child')
  const foreignRoot = requireHtmlElement(document, '#foreign-root')
  const foreignRootBtn = requireHtmlElement(document, '#foreign-root-btn')
  const foreignAncestor = requireHtmlElement(document, '#foreign-ancestor')
  const foreignAncestorBtn = requireHtmlElement(document, '#foreign-ancestor-btn')

  expect(foreignRoot.dataset.uiBound).toBeUndefined()
  expect(foreignAncestor.dataset.uiBound).toBeUndefined()
  expect(foreignRootBtn.hasAttribute('tabindex')).toBe(false)
  expect(foreignAncestorBtn.hasAttribute('tabindex')).toBe(false)
  expect(foreignChild.hasAttribute('tabindex')).toBe(false)

  outer1.focus()
  pressKey(outer1, 'ArrowRight')
  expect(document.activeElement).toBe(outer2)
  expect(inner1.tabIndex).toBe(0)
  expect(inner2.tabIndex).toBe(-1)

  inner1.focus()
  pressKey(inner1, 'ArrowRight')
  expect(document.activeElement).toBe(inner2)
  expect(outer2.tabIndex).toBe(0)

  foreignChild.focus()
  expect(pressKey(foreignChild, 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(foreignChild)

  foreignRootBtn.focus()
  expect(pressKey(foreignRootBtn, 'ArrowRight').defaultPrevented).toBe(false)

  foreignAncestorBtn.focus()
  expect(pressKey(foreignAncestorBtn, 'ArrowRight').defaultPrevented).toBe(false)
})

test('honors defaultPrevented, modifiers, composition, non-roving keys, and nested interactive keydown events', () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="group">
      <lumen-toggle id="first">
        First
        <input id="nested-input" type="text">
        <button id="nested-button" type="button">Menu</button>
        <div id="nested-editable" contenteditable="true" tabindex="0">Edit</div>
      </lumen-toggle>
      <lumen-toggle id="second">Second</lumen-toggle>
    </lumen-toggle-group>
  `

  const group = requireHtmlElement(document, '#group')
  const first = requireHtmlElement(document, '#first')
  const second = requireHtmlElement(document, '#second')
  const nestedInput = requireHtmlElement(document, '#nested-input')
  const nestedButton = requireHtmlElement(document, '#nested-button')
  const nestedEditable = requireHtmlElement(document, '#nested-editable')

  first.focus()

  first.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  pressKey(first, 'ArrowRight')
  expect(document.activeElement).toBe(first)

  group.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  pressKey(first, 'ArrowRight')
  expect(document.activeElement).toBe(first)

  const ignoredModifiers: readonly KeyboardEventInit[] = [
    { isComposing: true },
    { altKey: true },
    { ctrlKey: true },
    { metaKey: true }
  ]

  for (const init of ignoredModifiers) {
    expect(pressKey(first, 'ArrowRight', init).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(first)
  }

  for (const key of ['Escape', 'Tab']) {
    expect(pressKey(first, key).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(first)
  }

  pressKey(first, 'Enter')
  expect(document.activeElement).toBe(first)
  expect(first.getAttribute('aria-pressed')).toBe('true')

  pressKey(first, ' ')
  expect(document.activeElement).toBe(first)
  expect(first.getAttribute('aria-pressed')).toBe('false')

  for (const nested of [nestedInput, nestedButton, nestedEditable]) {
    nested.focus()
    expect(pressKey(nested, 'ArrowRight').defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(nested)
  }

  expect(second.tabIndex).toBe(-1)
})

test('supports ShadowRoot hosts and cleans up data-ui-bound and listeners across disconnect and reconnect', () => {
  const host = document.createElement('div')
  const shadow = host.attachShadow({ mode: 'open' })

  shadow.innerHTML = `
    <lumen-toggle-group id="shadow-group" dir="rtl">
      <lumen-toggle id="shadow-1">One</lumen-toggle>
      <lumen-toggle id="shadow-2">Two</lumen-toggle>
    </lumen-toggle-group>
  `
  document.body.append(host)

  const shadowGroup = requireHtmlElement(shadow, '#shadow-group')
  const shadow1 = requireHtmlElement(shadow, '#shadow-1')
  const shadow2 = requireHtmlElement(shadow, '#shadow-2')

  expect(shadow1.tabIndex).toBe(0)
  expect(shadow2.tabIndex).toBe(-1)

  shadow1.focus()
  shadowGroup.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  pressKey(shadow1, 'ArrowLeft')
  expect(shadow.activeElement).toBe(shadow1)

  pressKey(shadow1, 'ArrowLeft')
  expect(shadow.activeElement).toBe(shadow2)
  expect(shadow2.tabIndex).toBe(0)
  expect(shadow1.tabIndex).toBe(-1)

  document.body.innerHTML = `
    <lumen-toggle-group id="authored-bound" data-ui-bound="true">
      <lumen-toggle id="authored-1">One</lumen-toggle>
      <lumen-toggle id="authored-2">Two</lumen-toggle>
    </lumen-toggle-group>
    <lumen-toggle-group id="lifecycle">
      <lumen-toggle id="life-1">One</lumen-toggle>
      <lumen-toggle id="life-2">Two</lumen-toggle>
      <lumen-toggle id="life-3">Three</lumen-toggle>
    </lumen-toggle-group>
  `

  const authoredBound = requireHtmlElement(document, '#authored-bound')
  const lifecycle = requireHtmlElement(document, '#lifecycle')
  const life1 = requireHtmlElement(document, '#life-1')
  const life2 = requireHtmlElement(document, '#life-2')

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

test('updates roving tabindex when items are dynamically inserted or removed', async () => {
  document.body.innerHTML = `
    <lumen-toggle-group id="empty-group"></lumen-toggle-group>
    <lumen-toggle-group id="group">
      <lumen-toggle id="first">First</lumen-toggle>
      <lumen-toggle id="second">Second</lumen-toggle>
    </lumen-toggle-group>
  `

  const emptyGroup = requireHtmlElement(document, '#empty-group')
  const group = requireHtmlElement(document, '#group')
  const first = requireHtmlElement(document, '#first')
  const second = requireHtmlElement(document, '#second')

  const addedToEmpty = document.createElement('lumen-toggle')

  addedToEmpty.textContent = 'Created'
  emptyGroup.append(addedToEmpty)
  await flushMutations()
  expect(addedToEmpty.tabIndex).toBe(0)

  const prepended = document.createElement('lumen-toggle')

  prepended.textContent = 'Prepended'
  group.prepend(prepended)
  await flushMutations()
  expect(first.tabIndex).toBe(0)
  expect(prepended.tabIndex).toBe(-1)
  expect(second.tabIndex).toBe(-1)

  first.remove()
  await flushMutations()
  expect(prepended.tabIndex).toBe(0)
  expect(second.tabIndex).toBe(-1)
})
