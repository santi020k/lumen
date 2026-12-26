// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test } from 'vitest'

import { defineLumenElements } from './index.js'

const requireElement = <T extends Element>(element: T | null | undefined): T => {
  if (!element) throw new Error('Expected number field part')

  return element
}

const stepButton = (host: Element, direction: 'decrement' | 'increment'): HTMLButtonElement => {
  const button = host.querySelector(`button[data-ui-number-field-step="${direction}"]`)

  if (!(button instanceof HTMLButtonElement)) throw new Error(`Expected ${direction} button`)

  return button
}

const stepperMarkup = (attributes = '') =>
  `<form><lumen-number-field name="seats" decrement-label="Remove seat" increment-label="Add seat" ${attributes}></lumen-number-field></form>`

beforeAll(() => {
  defineLumenElements()
})
afterEach(() => {
  document.body.replaceChildren()
})

test('stays a plain number input without both stepper labels', () => {
  document.body.innerHTML = '<lumen-number-field value="2" decrement-label="Remove seat"></lumen-number-field>'
  const host = requireElement(document.querySelector('lumen-number-field'))

  expect(host.querySelector('.ui-number-field__stepper')).toBeNull()
  expect(host.querySelectorAll('button')).toHaveLength(0)
  expect(requireElement(host.querySelector('input')).type).toBe('number')
})

test('renders localized buttons that never submit the form', () => {
  document.body.innerHTML = stepperMarkup('id="seats" value="2"')
  const host = requireElement(document.querySelector('lumen-number-field'))
  const form = requireElement(document.querySelector('form'))
  const input = requireElement(host.querySelector('input'))
  const decrement = stepButton(host, 'decrement')
  const increment = stepButton(host, 'increment')
  let submitted = false

  form.addEventListener('submit', event => {
    submitted = true
    event.preventDefault()
  })

  expect(decrement.type).toBe('button')
  expect(increment.type).toBe('button')
  expect(decrement.getAttribute('aria-label')).toBe('Remove seat')
  expect(increment.getAttribute('aria-label')).toBe('Add seat')
  expect(increment.getAttribute('aria-controls')).toBe(input.id)
  expect(requireElement(host.querySelector('.ui-number-field__stepper')).children[1]).toBe(input)

  increment.click()

  expect(submitted).toBe(false)
  expect(Reflect.get(host, 'value')).toBe('3')

  host.setAttribute('increment-label', 'Add another seat')

  expect(increment.getAttribute('aria-label')).toBe('Add another seat')
})

test('steps within native min, max and step and fires host input and change events', () => {
  document.body.innerHTML = stepperMarkup('min="0" max="10" step="5" value="5"')
  const host = requireElement(document.querySelector('lumen-number-field'))
  const events: string[] = []

  host.addEventListener('input', event => {
    events.push(`${event.type}:${event.target === host}`)
  })
  host.addEventListener('change', event => {
    events.push(`${event.type}:${event.target === host}`)
  })

  stepButton(host, 'increment').click()
  expect(Reflect.get(host, 'value')).toBe('10')
  expect(events).toEqual(['input:true', 'change:true'])

  stepButton(host, 'increment').click()
  expect(Reflect.get(host, 'value')).toBe('10')
  expect(events).toHaveLength(2)

  stepButton(host, 'decrement').click()
  stepButton(host, 'decrement').click()
  stepButton(host, 'decrement').click()
  expect(Reflect.get(host, 'value')).toBe('0')
})

test('stays a plain number input with an empty label', () => {
  document.body.innerHTML =
    '<lumen-number-field value="2" decrement-label=" " increment-label="Add seat"></lumen-number-field>'
  const host = requireElement(document.querySelector('lumen-number-field'))

  expect(host.querySelectorAll('button')).toHaveLength(0)
  expect(requireElement(host.querySelector('input')).parentElement).toBe(host)
})

test('drops the stepper for step="any" in any case or another type and restores it after', () => {
  document.body.innerHTML = stepperMarkup('step="Any" value="1.5"')
  const host = requireElement(document.querySelector('lumen-number-field'))
  const input = requireElement(host.querySelector('input'))

  expect(host.querySelectorAll('button')).toHaveLength(0)
  expect(input.parentElement).toBe(host)

  host.setAttribute('step', '0.5')
  stepButton(host, 'increment').click()
  expect(Reflect.get(host, 'value')).toBe('2')

  host.setAttribute('step', 'ANY')
  expect(host.querySelectorAll('button')).toHaveLength(0)
  expect(input.value).toBe('2')

  host.removeAttribute('step')
  expect(host.querySelectorAll('button')).toHaveLength(2)

  host.setAttribute('type', 'text')
  expect(host.querySelectorAll('button')).toHaveLength(0)
  expect(input.parentElement).toBe(host)
})

test('disables the buttons with a disabled or read-only field', () => {
  document.body.innerHTML = stepperMarkup('value="1" readonly')
  const host = requireElement(document.querySelector('lumen-number-field'))
  const increment = stepButton(host, 'increment')

  expect(increment.disabled).toBe(true)

  host.removeAttribute('readonly')
  expect(increment.disabled).toBe(false)

  host.setAttribute('disabled', '')
  expect(increment.disabled).toBe(true)
  expect(stepButton(host, 'decrement').disabled).toBe(true)
})

test('removes the stepper when a label is removed and keeps the input', () => {
  document.body.innerHTML = stepperMarkup('value="4"')
  const host = requireElement(document.querySelector('lumen-number-field'))
  const input = requireElement(host.querySelector('input'))

  host.removeAttribute('decrement-label')

  expect(host.querySelector('.ui-number-field__stepper')).toBeNull()
  expect(input.parentElement).toBe(host)
  expect(input.value).toBe('4')
})

test('a reconnected or dynamically added element keeps one working stepper', () => {
  document.body.innerHTML = stepperMarkup('value="1"')
  const host = requireElement(document.querySelector('lumen-number-field'))
  const form = requireElement(document.querySelector('form'))

  stepButton(host, 'increment').click()
  host.remove()
  form.append(host)

  expect(host.querySelectorAll('.ui-number-field__stepper')).toHaveLength(1)
  expect(host.querySelectorAll('input')).toHaveLength(1)
  expect(host.querySelectorAll('button')).toHaveLength(2)
  expect(Reflect.get(host, 'value')).toBe('2')

  stepButton(host, 'increment').click()
  expect(Reflect.get(host, 'value')).toBe('3')

  const added = document.createElement('lumen-number-field')

  added.setAttribute('decrement-label', 'Less')
  added.setAttribute('increment-label', 'More')
  added.setAttribute('value', '7')
  form.append(added)

  stepButton(added, 'decrement').click()
  expect(Reflect.get(added, 'value')).toBe('6')
})
