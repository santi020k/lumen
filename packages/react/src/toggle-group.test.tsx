// @vitest-environment jsdom
import { act, createElement, createRef, type ReactNode, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Toggle, ToggleGroup } from './components.js'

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

const click = (target: HTMLButtonElement): void => {
  act(() => {
    target.click()
  })
}

const focusElement = (target: HTMLElement): void => {
  act(() => {
    target.focus()
  })
}

const ControlledGroupToggles = ({ onChange }: { onChange: (pressed: boolean) => void }) => {
  const [pressed, setPressed] = useState(false)

  return (
    <ToggleGroup aria-label="Formatting" role="group">
      <Toggle
        id="controlled"
        onPressedChange={next => {
          onChange(next)
          setPressed(next)
        }}
        pressed={pressed}
      >
        Bold
      </Toggle>
      <Toggle id="uncontrolled">Italic</Toggle>
    </ToggleGroup>
  )
}

const DynamicGroup = ({ allDisabled }: { allDisabled: boolean }) => (
  <fieldset disabled={allDisabled} id="outer-fieldset">
    <ToggleGroup>
      <Toggle id="a">A</Toggle>
      <Toggle id="b">B</Toggle>
    </ToggleGroup>
  </fieldset>
)

test('keeps static SSR markup byte-for-byte identical to the Dioxus toggle-group fixture', () => {
  const markup = renderToStaticMarkup(
    <ToggleGroup aria-label="Text style" role="group">
      <Toggle>Bold</Toggle>
      <Toggle pressed>Italic</Toggle>
    </ToggleGroup>
  )

  expect(markup).toBe(
    [
      '<div class="ui-toggle-group" data-ui-toggle-group="true" aria-label="Text style" role="group">',
      '<button aria-pressed="false" class="ui-toggle" data-ui-toggle="true" type="button">Bold</button>',
      '<button aria-pressed="true" class="ui-toggle" data-ui-toggle="true" type="button">Italic</button>',
      '</div>'
    ].join('')
  )
  expect(markup).not.toContain('data-ui-owner')
  expect(markup).not.toContain('data-ui-bound')
})

test('initializes roving tabIndex across supported items, excludes nested items, and forwards refs', () => {
  const objectRef = createRef<HTMLDivElement>()

  render(
    <ToggleGroup id="group" ref={objectRef}>
      <Toggle id="toggle">Bold</Toggle>
      <button id="plain-button" type="button">
        Plain
      </button>
      <a href="#format-guide" id="link">
        Format guide
      </a>
      {createElement('span', { id: 'menu', role: 'menuitem' }, 'Menu')}
      {createElement(
        'div',
        { id: 'composite', role: 'button' },
        createElement('button', { id: 'nested-button', type: 'button' }, 'Nested'),
        createElement('input', { 'aria-label': 'Filter', id: 'nested-input', type: 'text' })
      )}
    </ToggleGroup>
  )

  const group = getElement('group')

  expect(objectRef.current).toBe(group)
  expect(group.dataset.uiBound).toBe('true')
  expect(getButton('toggle').getAttribute('tabindex')).toBe('0')
  expect(getButton('toggle').tabIndex).toBe(0)
  expect(getButton('plain-button').tabIndex).toBe(-1)
  expect(getElement('link').tabIndex).toBe(-1)
  expect(getElement('menu').tabIndex).toBe(-1)
  expect(getElement('composite').tabIndex).toBe(-1)
  expect(getButton('nested-button').hasAttribute('tabindex')).toBe(false)

  focusElement(getButton('nested-button'))
  expect(press(getButton('nested-button'), 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(getButton('nested-button'))

  focusElement(getElement('nested-input'))
  expect(press(getElement('nested-input'), 'ArrowLeft').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(getElement('nested-input'))

  const capturedRefs: (HTMLDivElement | null)[] = []

  render(
    <ToggleGroup
      id="callback-group"
      key="callback"
      ref={node => {
        capturedRefs.push(node)
      }}
    >
      <Toggle id="callback-toggle">Bold</Toggle>
    </ToggleGroup>
  )

  expect(capturedRefs).toEqual([getElement('callback-group')])
})

test('roves focus with arrow, Home, and End keys without altering pressed state or emitting activation events', () => {
  const onPressedChange = vi.fn()
  const onClick = vi.fn()
  const onChange = vi.fn()
  const onIntent = vi.fn()

  container.addEventListener('click', onClick)
  container.addEventListener('change', onChange)
  container.addEventListener('ui:toggle-intent', onIntent)

  render(
    <ToggleGroup aria-label="Text style" role="group">
      <Toggle id="bold" onPressedChange={onPressedChange}>
        Bold
      </Toggle>
      <Toggle id="italic" onPressedChange={onPressedChange} pressed>
        Italic
      </Toggle>
      <Toggle id="underline" onPressedChange={onPressedChange}>
        Underline
      </Toggle>
    </ToggleGroup>
  )

  const bold = getButton('bold')
  const italic = getButton('italic')
  const underline = getButton('underline')

  focusElement(bold)

  const steps = [
    ['ArrowRight', italic],
    ['ArrowDown', underline],
    ['ArrowRight', bold],
    ['ArrowLeft', underline],
    ['ArrowUp', italic],
    ['Home', bold],
    ['End', underline]
  ] as const

  let current = bold

  for (const [key, expected] of steps) {
    expect(press(current, key).defaultPrevented).toBe(true)
    current = expected
    expect(document.activeElement).toBe(expected)
    expect(expected.tabIndex).toBe(0)
  }

  expect(bold.getAttribute('aria-pressed')).toBe('false')
  expect(italic.getAttribute('aria-pressed')).toBe('true')
  expect(underline.getAttribute('aria-pressed')).toBe('false')
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(onClick).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
  expect(onIntent).not.toHaveBeenCalled()
})

test('preserves individual Toggle activation, cancellation, and controlled state inside ToggleGroup', () => {
  const changes: boolean[] = []

  render(
    <ControlledGroupToggles
      onChange={next => {
        changes.push(next)
      }}
    />
  )

  const controlled = getButton('controlled')
  const uncontrolled = getButton('uncontrolled')

  focusElement(controlled)
  press(controlled, 'ArrowRight')
  expect(document.activeElement).toBe(uncontrolled)
  expect(controlled.getAttribute('aria-pressed')).toBe('false')
  expect(uncontrolled.getAttribute('aria-pressed')).toBe('false')

  click(uncontrolled)
  expect(uncontrolled.getAttribute('aria-pressed')).toBe('true')
  expect(controlled.getAttribute('aria-pressed')).toBe('false')

  click(controlled)
  expect(controlled.getAttribute('aria-pressed')).toBe('true')
  expect(changes).toEqual([true])

  const onPressedChange = vi.fn()
  const intent = vi.fn()

  container.addEventListener('ui:toggle-intent', intent)

  render(
    <ToggleGroup key="guard">
      <Toggle
        id="cancel-click"
        onClick={event => {
          event.preventDefault()
        }}
        onPressedChange={onPressedChange}
      >
        Click guarded
      </Toggle>
      <Toggle controlled id="controlled-flag" onPressedChange={onPressedChange}>
        Controlled flag
      </Toggle>
      <Toggle data-ui-controlled id="controlled-attribute" onPressedChange={onPressedChange}>
        Controlled attribute
      </Toggle>
      <Toggle aria-pressed="true" id="external-aria" onPressedChange={onPressedChange}>
        External aria
      </Toggle>
      <Toggle id="cancel-intent" onPressedChange={onPressedChange}>
        Intent guarded
      </Toggle>
    </ToggleGroup>
  )

  click(getButton('cancel-click'))
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(intent).not.toHaveBeenCalled()
  expect(getButton('cancel-click').getAttribute('aria-pressed')).toBe('false')

  click(getButton('controlled-flag'))
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(getButton('controlled-flag').getAttribute('aria-pressed')).toBe('false')

  onPressedChange.mockClear()
  click(getButton('controlled-attribute'))
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(getButton('controlled-attribute').getAttribute('aria-pressed')).toBe('false')

  onPressedChange.mockClear()
  click(getButton('external-aria'))
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(false)
  expect(getButton('external-aria').getAttribute('aria-pressed')).toBe('true')

  onPressedChange.mockClear()
  getButton('cancel-intent').addEventListener('ui:toggle-intent', event => {
    event.preventDefault()
  })
  click(getButton('cancel-intent'))
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(getButton('cancel-intent').getAttribute('aria-pressed')).toBe('false')
})

test('reverses horizontal arrows in RTL while keeping vertical, Home, and End semantics', () => {
  render(
    <ToggleGroup dir="rtl">
      <Toggle id="first">First</Toggle>
      <Toggle id="second">Second</Toggle>
      <Toggle id="third">Third</Toggle>
    </ToggleGroup>
  )

  const first = getButton('first')
  const second = getButton('second')
  const third = getButton('third')

  focusElement(first)
  press(first, 'ArrowRight')
  expect(document.activeElement).toBe(third)

  press(third, 'ArrowLeft')
  expect(document.activeElement).toBe(first)

  press(first, 'ArrowLeft')
  expect(document.activeElement).toBe(second)

  press(second, 'ArrowDown')
  expect(document.activeElement).toBe(third)

  press(third, 'ArrowUp')
  expect(document.activeElement).toBe(second)

  press(second, 'Home')
  expect(document.activeElement).toBe(first)

  press(first, 'End')
  expect(document.activeElement).toBe(third)
})

test('skips disabled, hidden, inert, and fieldset-disabled items while respecting first legend', async () => {
  render(
    <ToggleGroup>
      <Toggle disabled id="disabled-first">
        Disabled first
      </Toggle>
      <fieldset disabled id="fieldset">
        <legend>
          <Toggle id="legend-item">Legend</Toggle>
        </legend>
        <Toggle id="fieldset-body">Body</Toggle>
      </fieldset>
      <span hidden id="hidden-wrap">
        <Toggle id="hidden-item">Hidden</Toggle>
      </span>
      <span id="inert-wrap" inert>
        <Toggle id="inert-item">Inert</Toggle>
      </span>
      <Toggle id="last">Last</Toggle>
    </ToggleGroup>
  )

  const disabledFirst = getButton('disabled-first')
  const legendItem = getButton('legend-item')
  const fieldsetBody = getButton('fieldset-body')
  const hiddenItem = getButton('hidden-item')
  const inertItem = getButton('inert-item')
  const last = getButton('last')

  expect(disabledFirst.tabIndex).toBe(-1)
  expect(legendItem.tabIndex).toBe(0)
  expect(fieldsetBody.matches(':disabled')).toBe(true)
  expect(fieldsetBody.tabIndex).toBe(-1)
  expect(hiddenItem.tabIndex).toBe(-1)
  expect(inertItem.tabIndex).toBe(-1)

  focusElement(legendItem)
  press(legendItem, 'ArrowRight')
  expect(document.activeElement).toBe(last)

  // Re-enabling the fieldset makes its body button navigable immediately.
  getFieldset('fieldset').disabled = false
  await flushMicrotasks()
  press(last, 'ArrowLeft')
  expect(document.activeElement).toBe(fieldsetBody)

  // Navigating away from a dynamically disabled focused item still works, while hidden sources stay inert.
  fieldsetBody.disabled = true
  press(fieldsetBody, 'ArrowRight')
  expect(document.activeElement).toBe(last)

  last.hidden = true
  await flushMicrotasks()
  expect(press(last, 'Home').defaultPrevented).toBe(false)
  expect(legendItem.tabIndex).toBe(0)
  expect(last.tabIndex).toBe(-1)
})

test('retains an entry point on an entirely disabled native group and syncs React prop updates', () => {
  render(<DynamicGroup allDisabled />)

  const a = getButton('a')
  const b = getButton('b')

  expect(a.matches(':disabled')).toBe(true)
  expect(a.tabIndex).toBe(0)
  expect(b.tabIndex).toBe(-1)
  expect(press(a, 'ArrowRight').defaultPrevented).toBe(false)

  getFieldset('outer-fieldset').disabled = false
  expect(a.tabIndex).toBe(0)
  expect(b.tabIndex).toBe(-1)

  focusElement(a)
  press(a, 'End')
  expect(document.activeElement).toBe(b)

  render(
    <ToggleGroup key="react-updates">
      <Toggle disabled id="first">
        First
      </Toggle>
      <Toggle id="second">Second</Toggle>
    </ToggleGroup>
  )

  expect(getButton('first').tabIndex).toBe(-1)
  expect(getButton('second').tabIndex).toBe(0)

  render(
    <ToggleGroup key="react-updates">
      <Toggle disabled id="first">
        First
      </Toggle>
      <Toggle disabled id="second">
        Second
      </Toggle>
      <Toggle id="third">Third</Toggle>
    </ToggleGroup>
  )

  expect(getButton('second').tabIndex).toBe(-1)
  expect(getButton('third').tabIndex).toBe(0)
})

test('keeps aria-disabled items focusable in roving order while blocking Toggle activation', () => {
  const onPressedChange = vi.fn()

  render(
    <ToggleGroup>
      <Toggle aria-disabled="true" id="unavailable-first" onPressedChange={onPressedChange}>
        First unavailable
      </Toggle>
      <Toggle id="active" onPressedChange={onPressedChange}>
        Active
      </Toggle>
      {createElement('span', { 'aria-disabled': 'true', id: 'unavailable-menu', role: 'menuitem' }, 'Unavailable')}
    </ToggleGroup>
  )

  const unavailableFirst = getButton('unavailable-first')
  const active = getButton('active')
  const unavailableMenu = getElement('unavailable-menu')

  expect(unavailableFirst.tabIndex).toBe(-1)
  expect(active.tabIndex).toBe(0)
  expect(unavailableMenu.tabIndex).toBe(-1)

  focusElement(active)
  press(active, 'ArrowRight')
  expect(document.activeElement).toBe(unavailableMenu)
  expect(unavailableMenu.tabIndex).toBe(0)

  press(unavailableMenu, 'ArrowRight')
  expect(document.activeElement).toBe(unavailableFirst)
  expect(unavailableFirst.tabIndex).toBe(0)

  click(unavailableFirst)
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(unavailableFirst.getAttribute('aria-pressed')).toBe('false')
})

test('syncs roving tabIndex on focus while invoking consumer onFocus first', () => {
  const order: string[] = []

  render(
    <ToggleGroup
      onFocus={() => {
        order.push('consumer')
      }}
    >
      <Toggle id="first">First</Toggle>
      <Toggle id="second">Second</Toggle>
      <Toggle id="third">Third</Toggle>
    </ToggleGroup>
  )

  const first = getButton('first')
  const second = getButton('second')
  const third = getButton('third')

  expect(first.tabIndex).toBe(0)
  expect(second.tabIndex).toBe(-1)

  focusElement(third)
  expect(order).toEqual(['consumer'])
  expect(first.tabIndex).toBe(-1)
  expect(second.tabIndex).toBe(-1)
  expect(third.tabIndex).toBe(0)
})

test('isolates nested roving groups inside toolbars and nested ToggleGroups', () => {
  render(
    <div data-ui-toolbar>
      <button id="toolbar-start" type="button">
        Start
      </button>
      <ToggleGroup id="outer-group">
        <Toggle id="outer-1">Outer 1</Toggle>
        <ToggleGroup id="inner-group">
          <Toggle id="inner-1">Inner 1</Toggle>
          <Toggle id="inner-2">Inner 2</Toggle>
        </ToggleGroup>
        <Toggle id="outer-2">Outer 2</Toggle>
      </ToggleGroup>
      <button id="toolbar-end" type="button">
        End
      </button>
    </div>
  )

  const outer1 = getButton('outer-1')
  const outer2 = getButton('outer-2')
  const inner1 = getButton('inner-1')
  const inner2 = getButton('inner-2')

  expect(outer1.tabIndex).toBe(0)
  expect(outer2.tabIndex).toBe(-1)
  expect(inner1.tabIndex).toBe(0)
  expect(inner2.tabIndex).toBe(-1)

  focusElement(outer1)
  press(outer1, 'ArrowRight')
  expect(document.activeElement).toBe(outer2)

  focusElement(inner1)
  press(inner1, 'ArrowRight')
  expect(document.activeElement).toBe(inner2)
  expect(outer2.tabIndex).toBe(0)
  expect(outer1.tabIndex).toBe(-1)
})

test('respects foreign data-ui-owner boundaries while roving inside React-owned ancestors', () => {
  render(
    <>
      <ToggleGroup data-ui-owner="astro" id="astro-root">
        <Toggle id="astro-button-1">Astro 1</Toggle>
        <Toggle id="astro-button-2">Astro 2</Toggle>
      </ToggleGroup>
      <div data-ui-owner="elements">
        <ToggleGroup id="elements-root">
          <Toggle id="elements-button-1">Elements 1</Toggle>
          <Toggle id="elements-button-2">Elements 2</Toggle>
        </ToggleGroup>
      </div>
      <div data-ui-owner="react">
        <ToggleGroup id="react-ancestor-group">
          <Toggle id="react-1">React 1</Toggle>
          <span data-ui-owner="astro">
            <button id="foreign-child" type="button">
              Foreign
            </button>
          </span>
          <Toggle id="react-2">React 2</Toggle>
        </ToggleGroup>
      </div>
    </>
  )

  expect(getElement('astro-root').dataset.uiBound).toBeUndefined()
  expect(getButton('astro-button-1').hasAttribute('tabindex')).toBe(false)
  expect(getButton('astro-button-2').hasAttribute('tabindex')).toBe(false)
  focusElement(getButton('astro-button-1'))
  expect(press(getButton('astro-button-1'), 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(getButton('astro-button-1'))

  expect(getElement('elements-root').dataset.uiBound).toBeUndefined()
  expect(getButton('elements-button-1').hasAttribute('tabindex')).toBe(false)
  expect(getButton('elements-button-2').hasAttribute('tabindex')).toBe(false)

  const react1 = getButton('react-1')
  const react2 = getButton('react-2')
  const foreignChild = getButton('foreign-child')

  expect(getElement('react-ancestor-group').dataset.uiBound).toBe('true')
  expect(react1.tabIndex).toBe(0)
  expect(react2.tabIndex).toBe(-1)
  expect(foreignChild.hasAttribute('tabindex')).toBe(false)

  focusElement(react1)
  press(react1, 'ArrowRight')
  expect(document.activeElement).toBe(react2)

  focusElement(foreignChild)
  expect(press(foreignChild, 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(foreignChild)
  expect(foreignChild.hasAttribute('tabindex')).toBe(false)
})

test('honors defaultPrevented and ignores modifier, composing, and non-roving keys', () => {
  const order: string[] = []
  let cancelGroup = false

  render(
    <ToggleGroup
      onKeyDown={event => {
        order.push('group')
        if (cancelGroup) event.preventDefault()
      }}
    >
      <Toggle
        id="child-cancel"
        onKeyDown={event => {
          order.push('child')
          if (event.key === 'ArrowRight') event.preventDefault()
        }}
      >
        Child cancel
      </Toggle>
      <Toggle id="second">Second</Toggle>
      <Toggle id="third">Third</Toggle>
    </ToggleGroup>
  )

  const childCancel = getButton('child-cancel')
  const second = getButton('second')
  const third = getButton('third')

  focusElement(childCancel)
  expect(press(childCancel, 'ArrowRight').defaultPrevented).toBe(true)
  expect(order).toEqual(['child', 'group'])
  expect(document.activeElement).toBe(childCancel)

  cancelGroup = true
  focusElement(second)
  expect(press(second, 'ArrowRight').defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(second)

  cancelGroup = false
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
})

test('disconnects MutationObserver and cleans up owned data-ui-bound on unmount', () => {
  const disconnectSpy = vi.spyOn(MutationObserver.prototype, 'disconnect')

  render(
    <ToggleGroup id="cleanup-group">
      <Toggle id="first">First</Toggle>
      <Toggle id="second">Second</Toggle>
    </ToggleGroup>
  )

  const group = getElement('cleanup-group')

  expect(group.dataset.uiBound).toBe('true')

  act(() => {
    root.unmount()
  })

  expect(disconnectSpy).toHaveBeenCalledOnce()
  expect(group.dataset.uiBound).toBeUndefined()

  root = createRoot(container)
  render(
    <ToggleGroup data-ui-bound="true" id="existing-bound-group">
      <Toggle id="existing-bound-first">First</Toggle>
    </ToggleGroup>
  )

  const existingBound = getElement('existing-bound-group')

  expect(existingBound.dataset.uiBound).toBe('true')

  act(() => {
    root.unmount()
  })

  expect(existingBound.dataset.uiBound).toBe('true')
  root = createRoot(container)
})

test('roves from SVG descendants inside a toggle and prefers a leading menuitem over a later button', () => {
  render(
    <ToggleGroup>
      {createElement('span', { id: 'leading-menu', role: 'menuitem' }, 'Leading')}
      <Toggle id="icon-toggle">
        <svg aria-hidden="true" id="toggle-icon" viewBox="0 0 16 16">
          <path d="M2 2h12" id="toggle-icon-path" />
        </svg>
        Icon
      </Toggle>
      <Toggle id="trailing-toggle">Trailing</Toggle>
    </ToggleGroup>
  )

  const leadingMenu = getElement('leading-menu')
  const iconToggle = getButton('icon-toggle')
  const trailingToggle = getButton('trailing-toggle')
  const iconSvg = document.getElementById('toggle-icon')

  if (!(iconSvg instanceof SVGElement)) throw new Error('Missing SVG icon')

  expect(leadingMenu.getAttribute('tabindex')).toBe('0')
  expect(leadingMenu.tabIndex).toBe(0)
  expect(iconToggle.tabIndex).toBe(-1)
  expect(trailingToggle.tabIndex).toBe(-1)

  focusElement(iconToggle)
  const svgEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' })

  act(() => {
    iconSvg.dispatchEvent(svgEvent)
  })
  expect(svgEvent.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(trailingToggle)
  expect(trailingToggle.tabIndex).toBe(0)
})

test('handles dynamic data-ui-owner transitions and excludes nested React-owned descendants', async () => {
  render(
    <ToggleGroup data-ui-owner="astro" id="dynamic-owner">
      <Toggle id="owner-first">First</Toggle>
      <span data-ui-owner="react">
        <button id="nested-react-child" type="button">
          Nested React
        </button>
      </span>
      <Toggle id="owner-second">Second</Toggle>
    </ToggleGroup>
  )

  const group = getElement('dynamic-owner')
  const first = getButton('owner-first')
  const second = getButton('owner-second')
  const nestedReactChild = getButton('nested-react-child')

  expect(group.dataset.uiBound).toBeUndefined()
  expect(first.hasAttribute('tabindex')).toBe(false)
  expect(nestedReactChild.hasAttribute('tabindex')).toBe(false)

  render(
    <ToggleGroup id="dynamic-owner">
      <Toggle id="owner-first">First</Toggle>
      <span data-ui-owner="react">
        <button id="nested-react-child" type="button">
          Nested React
        </button>
      </span>
      <Toggle id="owner-second">Second</Toggle>
    </ToggleGroup>
  )

  expect(group.dataset.uiBound).toBe('true')
  expect(first.getAttribute('tabindex')).toBe('0')
  expect(second.getAttribute('tabindex')).toBe('-1')
  expect(nestedReactChild.hasAttribute('tabindex')).toBe(false)

  focusElement(first)
  press(first, 'ArrowRight')
  expect(document.activeElement).toBe(second)

  focusElement(nestedReactChild)
  expect(press(nestedReactChild, 'ArrowRight').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(nestedReactChild)

  render(
    <ToggleGroup data-ui-owner="elements" id="dynamic-owner">
      <Toggle id="owner-first">First</Toggle>
      <span data-ui-owner="react">
        <button id="nested-react-child" type="button">
          Nested React
        </button>
      </span>
      <Toggle id="owner-second">Second</Toggle>
    </ToggleGroup>
  )

  expect(group.dataset.uiBound).toBeUndefined()
  focusElement(second)
  expect(press(second, 'ArrowLeft').defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(second)

  render(
    <ToggleGroup data-ui-owner="react" id="dynamic-owner">
      <Toggle id="owner-first">First</Toggle>
      <Toggle id="owner-second">Second</Toggle>
    </ToggleGroup>
  )

  expect(group.dataset.uiBound).toBe('true')
  group.setAttribute('data-ui-owner', 'astro')
  await flushMicrotasks()
  expect(group.dataset.uiBound).toBeUndefined()
})
