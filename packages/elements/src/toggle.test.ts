// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenToggleElement } from './index.js'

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

const mountToggle = (attributes: Record<string, string> = {}, innerHtml = 'Bold'): HTMLElement => {
  const toggle = document.createElement('lumen-toggle')

  for (const [name, value] of Object.entries(attributes)) toggle.setAttribute(name, value)

  toggle.innerHTML = innerHtml
  document.body.append(toggle)

  return toggle
}

const pressKey = (target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  target.dispatchEvent(event)

  return event
}

const requireElement = (root: ParentNode, selector: string): Element => {
  const match = root.querySelector(selector)

  if (!match) throw new Error(`Expected element matching ${selector}`)

  return match
}

const requireHtmlElement = (root: ParentNode, selector: string): HTMLElement => {
  const match = requireElement(root, selector)

  if (!(match instanceof HTMLElement)) throw new Error(`Expected HTMLElement matching ${selector}`)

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

test('defaults to aria-pressed="false" and toggles pressed state on click and descendant click', () => {
  const toggle = mountToggle({}, '<span class="label">Bold</span>')
  const label = toggle.querySelector('span')

  if (!(toggle instanceof LumenToggleElement) || !label) throw new Error('Expected mounted toggle fixture')

  expect(toggle.classList.contains('ui-toggle')).toBe(true)
  expect(toggle.getAttribute('role')).toBe('button')
  expect(toggle.getAttribute('tabindex')).toBe('0')
  expect(toggle.hasAttribute('data-ui-toggle')).toBe(true)
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  toggle.click()
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(toggle.hasAttribute('pressed')).toBe(false)

  label.click()
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
})

test('activates on Enter and Space while ignoring repeat, modifiers, composition, and descendant key events', () => {
  const toggle = mountToggle({}, '<span class="inner">Italic</span>')
  const inner = toggle.querySelector('span')

  if (!inner) throw new Error('Expected nested span inside toggle')

  const clickListener = vi.fn()

  toggle.addEventListener('click', clickListener)

  const enterEvent = pressKey(toggle, 'Enter')

  expect(enterEvent.defaultPrevented).toBe(true)
  expect(clickListener).toHaveBeenCalledTimes(1)
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  const spaceEvent = pressKey(toggle, ' ')

  expect(spaceEvent.defaultPrevented).toBe(true)
  expect(clickListener).toHaveBeenCalledTimes(2)
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  const ignoredKeyOptions: readonly KeyboardEventInit[] = [
    { repeat: true },
    { ctrlKey: true },
    { altKey: true },
    { metaKey: true },
    { isComposing: true }
  ]

  for (const init of ignoredKeyOptions) {
    const enterIgnored = pressKey(toggle, 'Enter', init)
    const spaceIgnored = pressKey(toggle, ' ', init)

    expect(enterIgnored.defaultPrevented).toBe(false)
    expect(spaceIgnored.defaultPrevented).toBe(false)
  }

  const nestedEnter = pressKey(inner, 'Enter')
  const nestedSpace = pressKey(inner, ' ')

  expect(nestedEnter.defaultPrevented).toBe(false)
  expect(nestedSpace.defaultPrevented).toBe(false)
  expect(clickListener).toHaveBeenCalledTimes(2)
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
})

test('emits bubbling cancelable ui:toggle-intent and honors intent.preventDefault()', () => {
  const toggle = mountToggle()
  const intents = recordIntents(document.body)

  toggle.click()
  expect(intents).toEqual([{ bubbles: true, cancelable: true, detail: { pressed: true } }])
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  document.body.addEventListener(
    'ui:toggle-intent',
    event => {
      event.preventDefault()
    },
    { once: true }
  )

  toggle.click()
  expect(intents).toEqual([
    { bubbles: true, cancelable: true, detail: { pressed: true } },
    { bubbles: true, cancelable: true, detail: { pressed: false } }
  ])
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
})

test('honors consumer click listener preventDefault() for both pointer and keyboard activation', () => {
  const toggle = mountToggle()
  const intents = recordIntents(document.body)

  const cancelClick = (event: Event): void => {
    event.preventDefault()
  }

  toggle.addEventListener('click', cancelClick)

  toggle.click()
  pressKey(toggle, 'Enter')
  pressKey(toggle, ' ')

  expect(intents).toEqual([])
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  toggle.removeEventListener('click', cancelClick)

  pressKey(toggle, 'Enter')
  expect(intents).toEqual([{ bubbles: true, cancelable: true, detail: { pressed: true } }])
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
})

test.each(['data-ui-controlled', 'controlled'] as const)(
  'emits ui:toggle-intent without mutating aria-pressed when %s is set',
  attribute => {
    const toggle = mountToggle({ [attribute]: '' })
    const intents = recordIntents(document.body)

    toggle.click()
    pressKey(toggle, ' ')

    expect(intents).toEqual([
      { bubbles: true, cancelable: true, detail: { pressed: true } },
      { bubbles: true, cancelable: true, detail: { pressed: true } }
    ])
    expect(toggle.getAttribute('aria-pressed')).toBe('false')

    toggle.removeAttribute(attribute)
    toggle.click()
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
  }
)

test('treats controlled="false" as uncontrolled', () => {
  const toggle = mountToggle({ controlled: 'false' })

  toggle.click()
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
})

test('syncs pressed attribute on connect, dynamic updates, uncontrolled clicks, and removal', () => {
  const toggle = mountToggle({ pressed: '' })

  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  toggle.click()
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
  expect(toggle.getAttribute('pressed')).toBe('false')

  toggle.remove()
  document.body.append(toggle)
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  toggle.setAttribute('pressed', 'true')
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  toggle.setAttribute('pressed', 'false')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  toggle.setAttribute('pressed', '')
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  toggle.removeAttribute('pressed')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
})

test('blocks click and keyboard activation when disabled or aria-disabled and restores tabindex on re-enable', () => {
  const toggle = mountToggle({ tabindex: '2' })
  const intents = recordIntents(document.body)

  expect(toggle.getAttribute('tabindex')).toBe('2')
  expect(toggle.hasAttribute('aria-disabled')).toBe(false)

  toggle.setAttribute('disabled', '')
  expect(toggle.getAttribute('aria-disabled')).toBe('true')
  expect(toggle.getAttribute('tabindex')).toBe('-1')
  toggle.click()
  expect(pressKey(toggle, 'Enter').defaultPrevented).toBe(false)
  expect(pressKey(toggle, ' ').defaultPrevented).toBe(false)
  expect(intents).toEqual([])
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  toggle.removeAttribute('disabled')
  expect(toggle.hasAttribute('aria-disabled')).toBe(false)
  expect(toggle.getAttribute('tabindex')).toBe('2')
  toggle.click()
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  toggle.setAttribute('aria-disabled', 'true')
  expect(toggle.getAttribute('tabindex')).toBe('-1')
  toggle.click()
  expect(pressKey(toggle, 'Enter').defaultPrevented).toBe(false)
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  toggle.setAttribute('aria-disabled', 'false')
  expect(toggle.getAttribute('tabindex')).toBe('2')
  pressKey(toggle, ' ')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  const initiallyDisabled = mountToggle({ disabled: '' })

  expect(initiallyDisabled.getAttribute('aria-disabled')).toBe('true')
  expect(initiallyDisabled.getAttribute('tabindex')).toBe('-1')
  initiallyDisabled.remove()
  document.body.append(initiallyDisabled)
  expect(initiallyDisabled.getAttribute('aria-disabled')).toBe('true')
  expect(initiallyDisabled.getAttribute('tabindex')).toBe('-1')

  initiallyDisabled.setAttribute('disabled', 'false')
  expect(initiallyDisabled.hasAttribute('aria-disabled')).toBe(false)
  expect(initiallyDisabled.getAttribute('tabindex')).toBe('0')
  initiallyDisabled.click()
  expect(initiallyDisabled.getAttribute('aria-pressed')).toBe('true')
})

test('preserves authored tabindex="-1" when connected disabled or aria-disabled and across reconnect', () => {
  const disabledToggle = mountToggle({ disabled: '', tabindex: '-1' })

  expect(disabledToggle.getAttribute('aria-disabled')).toBe('true')
  expect(disabledToggle.getAttribute('tabindex')).toBe('-1')

  disabledToggle.remove()
  document.body.append(disabledToggle)
  expect(disabledToggle.getAttribute('tabindex')).toBe('-1')

  disabledToggle.removeAttribute('disabled')
  expect(disabledToggle.hasAttribute('aria-disabled')).toBe(false)
  expect(disabledToggle.getAttribute('tabindex')).toBe('-1')

  disabledToggle.remove()
  document.body.append(disabledToggle)
  expect(disabledToggle.getAttribute('tabindex')).toBe('-1')

  const ariaDisabledToggle = mountToggle({ 'aria-disabled': 'true', tabindex: '-1' })

  expect(ariaDisabledToggle.getAttribute('tabindex')).toBe('-1')

  ariaDisabledToggle.remove()
  document.body.append(ariaDisabledToggle)
  expect(ariaDisabledToggle.getAttribute('tabindex')).toBe('-1')

  ariaDisabledToggle.removeAttribute('aria-disabled')
  expect(ariaDisabledToggle.getAttribute('tabindex')).toBe('-1')
})

test('preserves explicit author aria-disabled values when disabled is toggled', () => {
  const authorFalse = mountToggle({ 'aria-disabled': 'false' })

  authorFalse.setAttribute('disabled', '')
  expect(authorFalse.getAttribute('aria-disabled')).toBe('true')
  expect(authorFalse.getAttribute('tabindex')).toBe('-1')
  authorFalse.removeAttribute('disabled')
  expect(authorFalse.getAttribute('aria-disabled')).toBe('false')
  expect(authorFalse.getAttribute('tabindex')).toBe('0')

  const authorTrue = mountToggle({ 'aria-disabled': 'true' })

  authorTrue.setAttribute('disabled', '')
  authorTrue.removeAttribute('disabled')
  expect(authorTrue.getAttribute('aria-disabled')).toBe('true')
  expect(authorTrue.getAttribute('tabindex')).toBe('-1')
  authorTrue.click()
  expect(authorTrue.getAttribute('aria-pressed')).toBe('false')

  authorTrue.removeAttribute('aria-disabled')
  expect(authorTrue.getAttribute('tabindex')).toBe('0')
  authorTrue.click()
  expect(authorTrue.getAttribute('aria-pressed')).toBe('true')

  const updatedWhileDisabled = mountToggle({ disabled: '' })

  updatedWhileDisabled.setAttribute('aria-disabled', 'false')
  expect(updatedWhileDisabled.getAttribute('aria-disabled')).toBe('true')
  updatedWhileDisabled.removeAttribute('disabled')
  expect(updatedWhileDisabled.getAttribute('aria-disabled')).toBe('false')
  expect(updatedWhileDisabled.getAttribute('tabindex')).toBe('0')
})

test('ignores clicks from nested interactive descendants while allowing non-interactive children', () => {
  const toggle = mountToggle(
    {},
    [
      '<span class="plain-text">Bold</span>',
      '<svg class="icon" viewBox="0 0 16 16"><path d="M0 0h16v16H0z"></path></svg>',
      '<button type="button" class="nested-button"><span class="nested-button-label">Menu</span></button>',
      '<a class="nested-link" href="#help">Help</a>',
      '<input class="nested-input" type="checkbox">',
      '<span class="nested-role-button" role="button">Info</span>',
      '<lumen-toggle class="nested-toggle">Nested</lumen-toggle>'
    ].join('')
  )
  const plainText = requireHtmlElement(toggle, '.plain-text')
  const svgPath = requireElement(toggle, 'svg path')
  const nestedButton = requireHtmlElement(toggle, '.nested-button')
  const nestedButtonLabel = requireHtmlElement(toggle, '.nested-button-label')
  const nestedLink = requireHtmlElement(toggle, '.nested-link')
  const nestedInput = requireHtmlElement(toggle, '.nested-input')
  const nestedRoleButton = requireHtmlElement(toggle, '.nested-role-button')
  const nestedToggle = requireHtmlElement(toggle, '.nested-toggle')

  const outerIntents: ToggleIntentRecord[] = []

  document.body.addEventListener('ui:toggle-intent', event => {
    if (event.target === toggle && event instanceof CustomEvent) {
      const detail: unknown = event.detail

      outerIntents.push({ bubbles: event.bubbles, cancelable: event.cancelable, detail })
    }
  })

  nestedButton.click()
  nestedButtonLabel.click()
  nestedLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  nestedInput.click()
  nestedRoleButton.click()
  nestedToggle.click()

  expect(outerIntents).toEqual([])
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
  expect(nestedToggle.getAttribute('aria-pressed')).toBe('true')

  plainText.click()
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(outerIntents).toEqual([{ bubbles: true, cancelable: true, detail: { pressed: true } }])

  svgPath.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
  expect(outerIntents).toEqual([
    { bubbles: true, cancelable: true, detail: { pressed: true } },
    { bubbles: true, cancelable: true, detail: { pressed: false } }
  ])
})

test('handles non-bubbling synthetic clicks once and preserves authored aria-pressed="true" on connect', () => {
  const toggle = mountToggle({ 'aria-pressed': 'true' })
  const intents = recordIntents(toggle)

  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  toggle.dispatchEvent(new MouseEvent('click', { bubbles: false, cancelable: true }))
  expect(intents).toEqual([{ bubbles: true, cancelable: true, detail: { pressed: false } }])
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
})

test('skips Elements toggle handling for direct or ancestor foreign [data-ui-owner]', () => {
  const directForeign = mountToggle({ 'data-ui-owner': 'react', disabled: '' })
  const wrapper = document.createElement('div')

  wrapper.setAttribute('data-ui-owner', 'react')
  wrapper.innerHTML = '<lumen-toggle>Foreign child</lumen-toggle>'
  document.body.append(wrapper)

  const wrappedForeign = wrapper.querySelector<HTMLElement>('lumen-toggle')

  if (!wrappedForeign) throw new Error('Expected wrapped foreign toggle')

  const intents = recordIntents(document.body)

  directForeign.click()
  pressKey(directForeign, 'Enter')
  wrappedForeign.click()
  pressKey(wrappedForeign, ' ')

  expect(intents).toEqual([])
  expect(directForeign.hasAttribute('aria-disabled')).toBe(false)
  expect(directForeign.getAttribute('tabindex')).toBe('0')
  expect(directForeign.getAttribute('aria-pressed')).toBe('false')
  expect(wrappedForeign.getAttribute('aria-pressed')).toBe('false')
})

test('supports ShadowRoot hosts and cleans up listeners across 3x disconnect/reconnect without duplicates', () => {
  const host = document.createElement('div')
  const shadow = host.attachShadow({ mode: 'open' })

  shadow.innerHTML = '<lumen-toggle>Shadow bold</lumen-toggle>'
  document.body.append(host)

  const shadowToggle = shadow.querySelector<HTMLElement>('lumen-toggle')

  if (!shadowToggle) throw new Error('Expected shadow toggle')

  shadowToggle.click()
  expect(shadowToggle.getAttribute('aria-pressed')).toBe('true')

  pressKey(shadowToggle, ' ')
  expect(shadowToggle.getAttribute('aria-pressed')).toBe('false')

  const toggle = mountToggle()
  const intents = recordIntents(document.body)
  const detachedIntents = recordIntents(toggle)

  toggle.remove()
  toggle.click()
  pressKey(toggle, 'Enter')
  expect(intents).toEqual([])
  expect(detachedIntents).toEqual([])
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  for (let i = 0; i < 3; i += 1) {
    document.body.append(toggle)
    toggle.remove()
  }

  document.body.append(toggle)

  toggle.click()
  expect(intents).toEqual([{ bubbles: true, cancelable: true, detail: { pressed: true } }])
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  pressKey(toggle, 'Enter')
  expect(intents).toEqual([
    { bubbles: true, cancelable: true, detail: { pressed: true } },
    { bubbles: true, cancelable: true, detail: { pressed: false } }
  ])
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  pressKey(toggle, ' ')
  expect(intents).toEqual([
    { bubbles: true, cancelable: true, detail: { pressed: true } },
    { bubbles: true, cancelable: true, detail: { pressed: false } },
    { bubbles: true, cancelable: true, detail: { pressed: true } }
  ])
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
})
