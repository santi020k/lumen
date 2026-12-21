// @vitest-environment jsdom

import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'

import { expect, test, vi } from 'vitest'

import { AmountField } from './amount-field.js'

test('AmountField keeps controlled drafts host-owned and submits canonical strings', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const drafts: string[] = []

  const render = (value: string, disabled = false) => {
    act(() => {
      root.render(
        createElement(
          'form',
          {},
          createElement(AmountField, {
            value,
            name: 'amount',
            locale: 'es-CO',
            'aria-label': 'Monto COP',
            disabled,
            onValueChange: draft => {
              drafts.push(draft)
            }
          })
        )
      )
    })
  }

  try {
    render('1234.50')

    const input = container.querySelector<HTMLInputElement>('[data-ui-amount-input]')
    const form = container.querySelector('form')

    if (!input || !form) throw new Error('Missing amount form')

    expect(input.closest('[data-ui-amount-field]')?.getAttribute('data-ui-owner')).toBe('react')
    expect(input.value).toBe('1.234,50')
    expect(new FormData(form).get('amount')).toBe('1234.50')

    act(() => {
      input.value = '9,50'

      input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    })

    expect(drafts).toEqual(['9.50'])
    expect(input.value).toBe('1.234,50')

    render('9.50')

    expect(input.value).toBe('9,50')

    render('9.50', true)

    expect(new FormData(form).has('amount')).toBe(false)
  } finally {
    act(() => {
      root.unmount()
    })
  }
})

test('uncontrolled amount survives parent loading renders and resets its submitted value', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const render = (disabled: boolean) => {
    act(() => {
      root.render(
        createElement(
          'form',
          {},
          createElement(AmountField, {
            defaultValue: '1234.50',
            name: 'amount',
            locale: 'es-CO',
            disabled
          })
        )
      )
    })
  }

  try {
    render(false)

    const input = container.querySelector<HTMLInputElement>('[data-ui-amount-input]')
    const form = container.querySelector('form')

    if (!input || !form) throw new Error('Missing uncontrolled amount form')

    act(() => {
      input.value = '9,50'

      input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    })

    render(true)

    expect(input.value).toBe('9,50')

    render(false)

    expect(new FormData(form).get('amount')).toBe('9.50')

    await act(async () => {
      form.reset()

      await new Promise<void>(resolve => {
        setTimeout(resolve, 0)
      })
    })

    expect(input.value).toBe('1.234,50')
    expect(new FormData(form).get('amount')).toBe('1234.50')
  } finally {
    act(() => {
      root.unmount()
    })
  }
})

test('updated uncontrolled default changes reset baseline without discarding the current draft', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = (defaultValue: string) => {
    act(() => {
      root.render(createElement('form', {}, createElement(AmountField, { defaultValue, name: 'amount' })))
    })
  }
  try {
    render('1.50')
    const input = container.querySelector<HTMLInputElement>('[data-ui-amount-input]')
    const form = container.querySelector('form')
    if (!input || !form) throw new Error('Missing amount default fixture')
    act(() => {
      input.value = '9.25'
      input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    })
    render('2.75')
    expect(input.value).toBe('9.25')
    expect(new FormData(form).get('amount')).toBe('9.25')
    await act(async () => {
      form.reset()
      await new Promise<void>(resolve => {
        setTimeout(resolve, 0)
      })
    })
    expect(input.value).toBe('2.75')
    expect(new FormData(form).get('amount')).toBe('2.75')
  } finally {
    act(() => {
      root.unmount()
    })
    container.remove()
  }
})

test('AmountField applies range validity, required state and constraint mirrors to both inputs', () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = (max: string) => {
    act(() => {
      root.render(
        createElement(
          'form',
          {},
          createElement(AmountField, {
            name: 'amount',
            'aria-label': 'Amount',
            required: true,
            min: '10',
            max,
            rangeUnderflowMessage: 'Mínimo {min}',
            defaultValue: '5'
          })
        )
      )
    })
  }

  try {
    render('100')

    const input = container.querySelector<HTMLInputElement>('[data-ui-amount-input]')
    const submission = container.querySelector<HTMLInputElement>('[data-ui-amount-value]')
    const form = container.querySelector('form')

    if (!input || !submission || !form) throw new Error('Missing amount range fixture')

    expect(input.required).toBe(true)
    expect(submission.required).toBe(true)
    expect(submission.getAttribute('min')).toBe('10')
    expect(submission.getAttribute('max')).toBe('100')
    expect(input.validationMessage).toBe('Mínimo 10')
    expect(form.checkValidity()).toBe(false)

    act(() => {
      input.value = '50'
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    })

    expect(input.validity.valid).toBe(true)

    render('20')

    expect(submission.getAttribute('max')).toBe('20')
    expect(input.validationMessage).toBe('Enter an amount of at most 20.')
    expect(new FormData(form).get('amount')).toBe('50')
  } finally {
    act(() => {
      root.unmount()
    })
    container.remove()
  }
})

test('AmountField reports an invalid bound without breaking sibling fields', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const error = vi.spyOn(window, 'reportError').mockImplementation(() => undefined)

  document.body.append(container)

  try {
    act(() => {
      root.render(
        createElement(
          'div',
          {},
          createElement(AmountField, { 'aria-label': 'Invalid', min: '1,000' }),
          createElement(AmountField, { 'aria-label': 'Valid' })
        )
      )
    })

    const [invalid, valid] = container.querySelectorAll<HTMLInputElement>('[data-ui-amount-input]')

    if (!invalid || !valid) throw new Error('Missing amount inputs')

    expect(error).toHaveBeenCalledWith(expect.any(RangeError))

    act(() => {
      valid.value = '1234'
      valid.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    })

    expect(valid.value).toBe('1,234')
  } finally {
    act(() => {
      root.unmount()
    })
    error.mockRestore()
    container.remove()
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

test('AmountField reports invalid bounds without reportError', () => {
  const container = document.createElement('div')
  const root = createRoot(container)

  document.body.append(container)

  try {
    withoutReportError(() => {
      act(() => {
        root.render(
          createElement(
            'div',
            {},
            createElement(AmountField, { 'aria-label': 'Invalid', max: '1e3' }),
            createElement(AmountField, { 'aria-label': 'Valid' })
          )
        )
      })

      expect(() => vi.runAllTimers()).toThrow(RangeError)
    })

    const valid = container.querySelectorAll<HTMLInputElement>('[data-ui-amount-input]')[1]

    if (!valid) throw new Error('Missing amount input')

    act(() => {
      valid.value = '1234'
      valid.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    })

    expect(valid.value).toBe('1,234')
  } finally {
    act(() => {
      root.unmount()
    })
    container.remove()
  }
})
