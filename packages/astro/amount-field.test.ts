// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'

import { assertLumenAmountFieldBounds } from './internal/amount-field.js'
import { cleanupAmountFields, initAmountFields } from './runtime/controllers/amount-field.js'

test('leaves formatting and change events to React and Elements on a mixed page', () => {
  const parts = '<input data-ui-amount-input><input data-ui-amount-value type="hidden">'
  const host = document.createElement('div')
  host.innerHTML = `
    <span data-ui-amount-field>${parts}</span>
    <span data-ui-amount-field data-ui-owner="react">${parts}</span>
    <lumen-amount-field data-ui-amount-field>${parts}</lumen-amount-field>
  `
  const changed = vi.fn()
  host.addEventListener('ui:amount-change', changed)
  document.body.append(host)

  try {
    initAmountFields(host)
    const inputs = [...host.querySelectorAll<HTMLInputElement>('[data-ui-amount-input]')]
    for (const input of inputs) {
      input.value = '1234'
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    expect(inputs.map(input => input.value)).toEqual(['1,234', '1234', '1234'])
    expect(changed).toHaveBeenCalledTimes(1)
  } finally {
    cleanupAmountFields()
    host.remove()
  }
})

test('reinitialization rebinds adopted amount resets without duplicate edits or losing drafts', async () => {
  const frame = document.createElement('iframe')
  const form = document.createElement('form')

  form.innerHTML =
    '<span data-ui-amount-field default-value="1"><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>'

  document.body.append(form, frame)

  const destination = frame.contentDocument
  const input = form.querySelector('input')
  const submission = form.querySelector<HTMLInputElement>('[data-ui-amount-value]')

  if (!destination || !input || !submission) throw new Error('Missing amount adoption fixture')

  const listener = vi.spyOn(input, 'addEventListener')
  const changed = vi.fn()

  form.addEventListener('ui:amount-change', changed)

  try {
    initAmountFields(document)

    input.value = '9.'

    input.dispatchEvent(new Event('input'))

    destination.body.append(destination.adoptNode(form))

    initAmountFields(destination)

    initAmountFields(destination)

    expect(input.value).toBe('9.')

    expect(listener).toHaveBeenCalledTimes(3)

    expect(changed).toHaveBeenCalledTimes(1)

    form.addEventListener(
      'reset',
      event => {
        event.preventDefault()
      },
      { once: true }
    )

    form.reset()

    await new Promise<void>(resolve => setTimeout(resolve, 0))

    expect(input.value).toBe('9.')

    form.reset()

    await new Promise<void>(resolve => setTimeout(resolve, 0))

    expect(input.value).toBe('1')

    expect(submission.value).toBe('1')
  } finally {
    form.remove()

    frame.remove()
  }
})

test('an invalid bound leaves only that field without enhancement so later fields still enhance', () => {
  const host = document.createElement('div')
  const error = vi.spyOn(window, 'reportError').mockImplementation(() => undefined)

  host.innerHTML = [
    '<span data-ui-amount-field min="1,000"><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>',
    '<span data-ui-amount-field max="1e3"><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>',
    '<span data-ui-amount-field><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>'
  ].join('')

  document.body.append(host)

  try {
    initAmountFields(host)

    const [first, second, third] = host.querySelectorAll<HTMLInputElement>('[data-ui-amount-input]')

    if (!first || !second || !third) throw new Error('Missing amount inputs')

    expect(error).toHaveBeenCalledTimes(2)

    third.value = '1234'

    third.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))

    expect(third.value).toBe('1,234')

    first.value = '1234'

    first.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))

    expect(first.value).toBe('1234')
  } finally {
    error.mockRestore()

    host.remove()
  }
})

test('AmountField rejects invalid bounds at render time with a clear message', () => {
  expect(() => {
    assertLumenAmountFieldBounds({ min: '0', max: '1000.50' })
  }).not.toThrow()

  expect(() => {
    assertLumenAmountFieldBounds({ min: '' })
  }).not.toThrow()

  expect(() => {
    assertLumenAmountFieldBounds({ min: '1,000' })
  }).toThrow('AmountField received an invalid min "1,000"')

  expect(() => {
    assertLumenAmountFieldBounds({ max: '1e3' })
  }).toThrow(RangeError)

  expect(() => {
    assertLumenAmountFieldBounds({ max: `${'9'.repeat(10_000)}x` })
  }).toThrow(/invalid max "9{64}…"/u)
})

// Simulates browsers without `window.reportError` (Safari before 15.4).
const withoutReportError = (run: () => void): void => {
  const own = Object.getOwnPropertyDescriptor(window, 'reportError')

  Object.defineProperty(window, 'reportError', { configurable: true, value: undefined, writable: true })

  vi.useFakeTimers()

  try {
    run()
  } finally {
    vi.useRealTimers()

    if (own) Object.defineProperty(window, 'reportError', own)
    else Reflect.deleteProperty(window, 'reportError')
  }
}

test('reports invalid bounds without reportError and keeps enhancing later fields', () => {
  const host = document.createElement('div')
  const runtimeErrors: unknown[] = []

  const onRuntimeError = (event: Event): void => {
    if (event instanceof CustomEvent) runtimeErrors.push(event.detail)
  }

  host.innerHTML = [
    '<span data-ui-amount-field min="1,000"><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>',
    '<span data-ui-amount-field><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>'
  ].join('')

  document.body.append(host)

  document.addEventListener('ui:runtime-error', onRuntimeError)

  try {
    withoutReportError(() => {
      initAmountFields(host)

      const [detail] = runtimeErrors

      expect(runtimeErrors).toHaveLength(1)
      expect(
        typeof detail === 'object' && detail !== null && 'error' in detail && detail.error instanceof RangeError
      ).toBe(true)
      expect(() => vi.runAllTimers()).toThrow(RangeError)
    })

    const valid = host.querySelectorAll<HTMLInputElement>('[data-ui-amount-input]')[1]

    if (!valid) throw new Error('Missing amount input')

    valid.value = '1234'

    valid.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))

    expect(valid.value).toBe('1,234')
  } finally {
    document.removeEventListener('ui:runtime-error', onRuntimeError)

    host.remove()
  }
})

test('cleanupAmountFields destroys controllers and initAmountFields prunes detached roots', () => {
  const first = document.createElement('span')
  const second = document.createElement('span')

  first.setAttribute('data-ui-amount-field', '')
  first.innerHTML = '<input data-ui-amount-input><input data-ui-amount-value type="hidden">'
  second.setAttribute('data-ui-amount-field', '')
  second.innerHTML = '<input data-ui-amount-input><input data-ui-amount-value type="hidden">'

  document.body.append(first, second)

  try {
    initAmountFields(document)

    const firstInput = first.querySelector<HTMLInputElement>('[data-ui-amount-input]')
    const secondInput = second.querySelector<HTMLInputElement>('[data-ui-amount-input]')

    if (!firstInput || !secondInput) throw new Error('Missing amount inputs')

    first.remove()
    initAmountFields(document)

    // Re-attaching a pruned field creates a fresh controller instead of reusing a stale binding.
    document.body.append(first)
    initAmountFields(document)

    firstInput.value = '1234'
    firstInput.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    expect(firstInput.value).toBe('1,234')

    cleanupAmountFields()

    secondInput.value = '5678'
    secondInput.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    expect(secondInput.value).toBe('5678')

    initAmountFields(document)

    secondInput.value = '9012'
    secondInput.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    expect(secondInput.value).toBe('9,012')
  } finally {
    cleanupAmountFields()
    first.remove()
    second.remove()
  }
})
