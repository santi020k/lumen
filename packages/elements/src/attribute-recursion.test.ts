import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

/*
 * A render that writes an attribute its element observes calls itself again, because setting even an
 * unchanged value queues `attributeChangedCallback`. Unguarded, jsdom reports each stack overflow and
 * keeps going, which stalls the Vitest worker. Every element here is registered through a subclass
 * that counts nested callbacks, so a re-entering render fails its test quickly instead.
 */

/** Far deeper than any element nests callbacks; a self-triggering render crosses it at once. */
const maximumCallbackDepth = 64

class AttributeRecursionError extends Error {}

const registeredTagNames: string[] = []
const callbackCounts = new Map<string, number>()
const reportedErrors: unknown[] = []
let callbackDepth = 0
let recursion: string | undefined

const guardAttributeCallback = (tagName: string, element: CustomElementConstructor): CustomElementConstructor => {
  const callback: unknown = Reflect.get(element.prototype, 'attributeChangedCallback')

  if (typeof callback !== 'function') return element

  return class extends element {
    attributeChangedCallback(...args: unknown[]): void {
      // After a trip every nested callback fails immediately, so the stack unwinds without re-rendering.
      if (recursion !== undefined) throw new AttributeRecursionError(recursion)

      callbackCounts.set(tagName, (callbackCounts.get(tagName) ?? 0) + 1)

      callbackDepth += 1

      try {
        if (callbackDepth > maximumCallbackDepth) {
          recursion = `<${tagName}> re-entered attributeChangedCallback for "${String(args[0])}"`

          throw new AttributeRecursionError(recursion)
        }

        Reflect.apply(callback, this, args)
      } finally {
        callbackDepth -= 1
      }
    }
  }
}

const isRecursionError = (error: unknown): boolean =>
  error instanceof AttributeRecursionError ||
  (error instanceof RangeError && error.message.includes('Maximum call stack size exceeded'))

/** Returns the recursion seen since the last call, then clears it for the next element. */
const takeRecursion = (): string | undefined => {
  const reported = reportedErrors.find(isRecursionError)
  const found = recursion ?? (reported instanceof Error ? reported.message : undefined)

  recursion = undefined

  reportedErrors.length = 0

  return found
}

const connect = (tagName: string, attributes: Readonly<Record<string, string>> = {}): HTMLElement => {
  const element = document.createElement(tagName)

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  document.body.append(element)

  return element
}

const observedAttributesOf = (tagName: string): string[] => {
  const observed: unknown = Reflect.get(customElements.get(tagName) ?? {}, 'observedAttributes')

  return Array.isArray(observed) ? observed.filter((name): name is string => typeof name === 'string') : []
}

beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))

  // jsdom reports callback exceptions here; a recorded overflow fails the owning test.
  window.addEventListener('error', event => {
    reportedErrors.push(event.error)

    event.preventDefault()
  })

  defineLumenElements({
    define(name, elementClass, options) {
      registeredTagNames.push(name)

      customElements.define(name, guardAttributeCallback(name, elementClass), options)
    },
    get: name => customElements.get(name)
  })

  // Chart elements register through the same guarded registry once their module loads.
  await customElements.whenDefined('lumen-sparkline')
})

afterEach(() => {
  document.body.replaceChildren()

  callbackCounts.clear()

  takeRecursion()
})

test('a sparkline renders once per author change and keeps its image name', () => {
  const sparkline = connect('lumen-sparkline', { label: 'Weekly trend', values: '[1,4,2]' })

  expect(takeRecursion()).toBeUndefined()

  callbackCounts.clear()

  sparkline.setAttribute('values', '[3,1,5,2]')

  sparkline.setAttribute('label', 'Updated trend')

  sparkline.setAttribute('tone', 'success')

  Reflect.set(sparkline, 'values', [2, 2, 8])

  expect(takeRecursion()).toBeUndefined()
  // Three author writes, three callbacks: the render's own `role` and `aria-label` writes add none.
  expect(callbackCounts.get('lumen-sparkline')).toBe(3)
  expect(sparkline.getAttribute('role')).toBe('img')
  expect(sparkline.getAttribute('aria-label')).toBe('Updated trend')
  expect(sparkline.classList.contains('ui-chart-tone--success')).toBe(true)
  expect(sparkline.querySelector('.ui-sparkline__line')).not.toBeNull()

  const empty = connect('lumen-sparkline', { values: '[]' })

  empty.setAttribute('label', 'No sales yet')

  expect(takeRecursion()).toBeUndefined()
  expect(empty.getAttribute('role')).toBe('img')
  expect(empty.getAttribute('aria-label')).toBe('No sales yet')
})

test.each([
  ['lumen-icon', { name: 'check' }],
  ['lumen-graphic', {}],
  ['lumen-illustration', { variant: 'success' }]
])('a labelled %s keeps its image semantics without re-rendering itself', (tagName, attributes) => {
  const element = document.createElement(tagName)

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  element.setAttribute('label', 'Saved')

  expect(takeRecursion()).toBeUndefined()

  document.body.append(element)

  element.setAttribute('label', 'Saved again')

  expect(takeRecursion()).toBeUndefined()
  expect(element.getAttribute('role')).toBe('img')
  expect(element.getAttribute('aria-label')).toBe('Saved again')
  expect(element.hasAttribute('aria-hidden')).toBe(false)
})

test('a decorative icon drops its image name without re-rendering itself', () => {
  const icon = connect('lumen-icon', { label: 'Saved', name: 'check' })

  icon.setAttribute('decorative', '')

  expect(takeRecursion()).toBeUndefined()
  expect(icon.hasAttribute('role')).toBe(false)
  expect(icon.hasAttribute('aria-label')).toBe(false)
  expect(icon.getAttribute('aria-hidden')).toBe('true')
})

test.each(['lumen-graphic', 'lumen-illustration'])('an unlabelled %s becomes decorative', tagName => {
  const element = connect(tagName, { label: 'Saved' })

  element.removeAttribute('label')

  expect(takeRecursion()).toBeUndefined()
  expect(element.hasAttribute('role')).toBe(false)
  expect(element.hasAttribute('aria-label')).toBe(false)
  expect(element.getAttribute('aria-hidden')).toBe('true')
})

const announcementChanges = [
  ['role', 'img'],
  ['aria-live', 'polite'],
  ['announce', 'assertive'],
  ['role', 'presentation'],
  ['aria-live', 'off'],
  ['announce', 'off']
] as const

test('no element re-renders itself when role, aria-live, or announce change', () => {
  expect(registeredTagNames).toEqual(expect.arrayContaining(['lumen-sparkline', 'lumen-toast', 'lumen-icon']))

  const failures: string[] = []

  for (const tagName of registeredTagNames) {
    const element = document.createElement(tagName)

    // A label makes image-like elements write their own `role` and `aria-label`.
    element.setAttribute('label', 'Recursion guard')

    element.setAttribute('role', 'region')

    element.setAttribute('aria-live', 'polite')

    document.body.append(element)

    for (const [name, value] of announcementChanges) element.setAttribute(name, value)

    for (const [name] of announcementChanges) element.removeAttribute(name)

    element.remove()

    const found = takeRecursion()

    if (found) failures.push(found)
  }

  expect(failures).toEqual([])
})

// Walks every registered element and every attribute it observes: about a second alone, but over
// five under a parallel turbo run such as the pre-push hook, so it gets its own timeout.
test('no element re-renders itself when any attribute it observes changes', () => {
  const failures: string[] = []

  for (const tagName of registeredTagNames) {
    const element = connect(tagName)

    for (const name of observedAttributesOf(tagName)) {
      for (const value of ['1', 'true', '']) element.setAttribute(name, value)

      element.removeAttribute(name)
    }

    element.remove()

    const found = takeRecursion()

    if (found) failures.push(found)
  }

  expect(failures).toEqual([])
}, 30_000)
