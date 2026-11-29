// @vitest-environment jsdom

import { expect, test, vi } from 'vitest'

import { defineLumenElements } from './define.js'

test('amount element forwards naming, form and disabled state and supports changes and reset', async () => {
  defineLumenElements()

  const form = document.createElement('form')
  const field = document.createElement('lumen-amount-field')

  field.setAttribute('name', 'amount')

  field.setAttribute('locale', 'es-CO')

  field.setAttribute('default-value', '1234.50')

  field.setAttribute('aria-label', 'Monto COP')

  form.append(field)

  document.body.append(form)

  try {
    const input = field.querySelector<HTMLInputElement>('[data-ui-amount-input]')

    if (!input) throw new Error('Missing amount input')

    expect(input.value).toBe('1.234,50')
    expect(input.getAttribute('aria-label')).toBe('Monto COP')
    expect(new FormData(form).get('amount')).toBe('1234.50')

    input.value = '9,50'

    input.dispatchEvent(new InputEvent('input', { bubbles: true }))

    expect(field.getAttribute('value')).toBe('9.50')

    field.setAttribute('disabled', '')

    expect(new FormData(form).has('amount')).toBe(false)

    field.removeAttribute('disabled')

    form.reset()

    await new Promise<void>(resolve => {
      setTimeout(resolve, 0)
    })

    expect(input.value).toBe('1.234,50')
    expect(field.getAttribute('value')).toBe('1234.50')
  } finally {
    form.remove()
  }
})

test('amount element clears and updates its generated ID when the host ID changes', () => {
  defineLumenElements()

  const field = document.createElement('lumen-amount-field')

  field.id = 'amount'

  document.body.append(field)

  try {
    const input = field.querySelector<HTMLInputElement>('[data-ui-amount-input]')

    if (!input) throw new Error('Missing amount input')

    expect(input.id).toBe('amount-input')

    field.removeAttribute('id')

    expect(input.hasAttribute('id')).toBe(false)

    field.id = 'replacement'

    expect(input.id).toBe('replacement-input')

    field.id = ''

    expect(input.hasAttribute('id')).toBe(false)
  } finally {
    field.remove()
  }
})

test('amount element restores a supplied input ID after removing the host ID', () => {
  defineLumenElements()

  const field = document.createElement('lumen-amount-field')

  field.innerHTML = '<input data-ui-amount-input id="authored-amount">'

  document.body.append(field)

  try {
    const input = field.querySelector('input')

    if (!input) throw new Error('Missing authored amount input')

    expect(input.id).toBe('authored-amount')

    field.id = 'owner'

    expect(input.id).toBe('owner-input')

    field.removeAttribute('id')

    expect(input.id).toBe('authored-amount')
  } finally {
    field.remove()
  }
})

test('amount element preserves input IDs authored after mount and while generated', () => {
  defineLumenElements()

  const field = document.createElement('lumen-amount-field')

  document.body.append(field)

  try {
    const input = field.querySelector('input')

    if (!input) throw new Error('Missing amount input')

    input.id = 'late-authored'

    field.setAttribute('required', '')

    expect(input.id).toBe('late-authored')

    input.id = 'changed-authored'

    field.setAttribute('locale', 'en')

    expect(input.id).toBe('changed-authored')

    field.id = 'host'

    input.id = 'edited-generated'

    field.setAttribute('name', 'amount')

    expect(input.id).toBe('host-input')

    field.removeAttribute('id')

    expect(input.id).toBe('edited-generated')

    input.removeAttribute('id')

    field.removeAttribute('required')

    expect(input.hasAttribute('id')).toBe(false)
  } finally {
    field.remove()
  }
})

test('amount element tracks a replacement child identity across reconnects', () => {
  defineLumenElements()

  const field = document.createElement('lumen-amount-field')

  field.innerHTML = '<input data-ui-amount-input id="original-child">'

  document.body.append(field)

  field.remove()

  field.innerHTML = '<input data-ui-amount-input id="replacement-child">'

  document.body.append(field)

  try {
    const input = field.querySelector('input')

    if (!input) throw new Error('Missing replacement input')

    expect(input.id).toBe('replacement-child')

    field.id = 'host'

    field.removeAttribute('id')

    expect(input.id).toBe('replacement-child')
  } finally {
    field.remove()
  }
})

test('amount element validates min and max and mirrors required onto the submitted input', () => {
  defineLumenElements()

  const form = document.createElement('form')
  const field = document.createElement('lumen-amount-field')

  field.setAttribute('name', 'amount')
  field.setAttribute('aria-label', 'Amount')
  field.setAttribute('required', '')
  field.setAttribute('min', '1')
  field.setAttribute('max', '9.5')
  field.setAttribute('range-overflow-message', 'Hasta {max}')

  form.append(field)

  document.body.append(form)

  try {
    const input = field.querySelector<HTMLInputElement>('[data-ui-amount-input]')
    const submission = field.querySelector<HTMLInputElement>('[data-ui-amount-value]')

    if (!input || !submission) throw new Error('Missing amount inputs')

    expect(input.validity.valueMissing).toBe(true)
    expect(submission.required).toBe(true)
    expect(submission.getAttribute('max')).toBe('9.5')

    input.value = '12'

    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))

    expect(input.validationMessage).toBe('Hasta 9.5')
    expect(form.checkValidity()).toBe(false)

    field.setAttribute('max', '20')

    expect(input.validity.valid).toBe(true)
    expect(new FormData(form).get('amount')).toBe('12')

    field.removeAttribute('required')

    expect(submission.required).toBe(false)
  } finally {
    form.remove()
  }
})

test('an invalid bound leaves only that element without enhancement until a valid bound arrives', () => {
  defineLumenElements()

  const error = vi.spyOn(window, 'reportError').mockImplementation(() => undefined)
  const invalid = document.createElement('lumen-amount-field')
  const valid = document.createElement('lumen-amount-field')

  invalid.setAttribute('min', '1,000')

  document.body.append(invalid, valid)

  try {
    const invalidInput = invalid.querySelector<HTMLInputElement>('[data-ui-amount-input]')
    const validInput = valid.querySelector<HTMLInputElement>('[data-ui-amount-input]')

    if (!invalidInput || !validInput) throw new Error('Missing amount inputs')

    expect(error).toHaveBeenCalledTimes(1)

    validInput.value = '1234'

    validInput.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))

    expect(validInput.value).toBe('1,234')

    invalid.setAttribute('min', '1000')

    invalidInput.value = '1234'

    invalidInput.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))

    expect(invalidInput.value).toBe('1,234')
    expect(invalid.getAttribute('value')).toBe('1234')
  } finally {
    error.mockRestore()

    invalid.remove()

    valid.remove()
  }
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

test('reports invalid bounds without reportError and retries only when a bound changes', () => {
  defineLumenElements()

  const field = document.createElement('lumen-amount-field')

  field.setAttribute('min', '1e3')

  try {
    withoutReportError(() => {
      document.body.append(field)

      expect(() => vi.runAllTimers()).toThrow(RangeError)

      field.setAttribute('aria-label', 'Deposit')

      field.setAttribute('placeholder', '0.00')

      expect(vi.getTimerCount()).toBe(0)

      field.setAttribute('max', '1e4')

      expect(vi.getTimerCount()).toBe(1)

      expect(() => vi.runAllTimers()).toThrow(RangeError)

      field.removeAttribute('max')

      expect(() => vi.runAllTimers()).toThrow(RangeError)

      field.setAttribute('min', '1000')

      expect(vi.getTimerCount()).toBe(0)
    })

    const input = field.querySelector<HTMLInputElement>('[data-ui-amount-input]')

    if (!input) throw new Error('Missing amount input')

    expect(input.getAttribute('aria-label')).toBe('Deposit')

    input.value = '1234'

    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))

    expect(input.value).toBe('1,234')
  } finally {
    field.remove()
  }
})
