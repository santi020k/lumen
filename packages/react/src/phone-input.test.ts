// @vitest-environment jsdom

import { createEmptyLumenPhoneNumber, getLumenPhoneCountry } from '@santi020k/lumen-core/phone'
import { getLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flag-sources'
import { loadLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flags'
import { loadLumenPhoneEngine } from '@santi020k/lumen-core/phone-loader'
import { act, createElement, createRef, type SyntheticEvent } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import { PhoneInput, PhoneNumber } from './components.js'

// These tests cover a loaded engine; phone-engine-loading.test.ts covers the input before it loads.
beforeAll(async () => {
  await loadLumenPhoneEngine()
})

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

let root: Root | undefined
const mounted: Root[] = []
const country = getLumenPhoneCountry('CO')
if (!country) throw new Error('Missing phone fixture country')

const mount = async (props: Parameters<typeof PhoneInput>[0]) => {
  const container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => {
    await Promise.resolve()
    root?.render(createElement('form', null, createElement(PhoneInput, props)))
  })
  const input = container.querySelector('input')
  const select = container.querySelector('select')
  if (!input || !select) throw new Error('Missing phone controls')
  return { container, input, select }
}

/** Flags load after render; wait for a region's artwork inside act so its state update is flushed. */
const flagSettled = async (region: string) => {
  await act(async () => {
    await loadLumenPhoneFlagSource(region)
  })
}

afterEach(async () => {
  await act(async () => {
    await Promise.resolve()
    root?.unmount()

    for (const extraRoot of mounted.splice(0)) extraRoot.unmount()
  })
  root = undefined
  document.body.replaceChildren()
  vi.useRealTimers()
})

test('associates labels, input attributes and refs without DOM patches', async () => {
  const ref = createRef<HTMLInputElement>()
  const { input } = await mount({
    id: 'contact-phone',
    required: true,
    inputRef: ref,
    inputProps: { maxLength: 30, 'aria-describedby': 'phone-hint' }
  })
  expect(input.id).toBe('contact-phone')
  expect(input.required).toBe(true)
  expect(input.maxLength).toBe(30)
  expect(input.getAttribute('aria-describedby')).toBe('phone-hint')
  expect(ref.current).toBe(input)
})

test.each([
  { disabled: true },
  { readOnly: true },
  { inputProps: { disabled: true } },
  { inputProps: { readOnly: true } }
])('locks both controls for %j', async props => {
  const { input, select } = await mount(props)
  expect(select.disabled).toBe(true)
  expect(input.disabled || input.readOnly).toBe(true)
})

test('keeps controlled country and bundled flag in sync', async () => {
  const us = getLumenPhoneCountry('US')
  if (!us) throw new Error('Missing US fixture')
  const { container, select } = await mount({ value: createEmptyLumenPhoneNumber(us), defaultCountryValue: 'CO' })
  expect(select.value).toBe('US')
  await flagSettled('US')
  const flag = container.querySelector('img')
  const initialSource = flag?.src
  expect(initialSource).toBe(getLumenPhoneFlagSource('US'))
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+1')
  await act(async () => {
    await Promise.resolve()
    root?.render(
      createElement('form', null, createElement(PhoneInput, { value: createEmptyLumenPhoneNumber(country) }))
    )
  })
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+57')
  await flagSettled('CO')
  expect(container.querySelector('img')?.src).toBe(getLumenPhoneFlagSource('CO'))
})

test('keeps errors scoped to each instance and clears validity when corrected', async () => {
  const { container, input } = await mount({
    defaultCountryValue: 'CO',
    defaultValue: '3',
    inputProps: { 'aria-describedby': 'hint' }
  })
  const error = container.querySelector('[role="alert"]')
  expect(error?.id).toBe(input.getAttribute('aria-errormessage'))
  expect(input.getAttribute('aria-describedby')).toContain('hint')
  expect(input.validity.customError).toBe(true)
  await act(async () => {
    await Promise.resolve()
    root?.render(
      createElement(
        'form',
        null,
        createElement(PhoneInput, {
          value: { country, e164: '+576015550123', isValid: true, nationalNumber: '(601) 5550123' }
        })
      )
    )
  })
  expect(input.getAttribute('aria-invalid')).toBeNull()
  expect(input.validity.customError).toBe(false)
  expect(container.querySelector('[role="alert"]')).toBeNull()
})

test('restores the initial country and number on form reset', async () => {
  const { container, select, input } = await mount({ defaultCountryValue: 'CO', defaultValue: '6015550123' })
  await act(async () => {
    await Promise.resolve()
    select.value = 'US'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(select.value).toBe('US')
  await act(async () => {
    await Promise.resolve()
    container.querySelector('form')?.reset()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  expect(select.value).toBe('CO')
  expect(input.value).toBe('(601) 5550123')
})

test('honors a cancelled reset and keeps the edited uncontrolled phone number', async () => {
  const container = document.createElement('div')

  document.body.append(container)
  const localRoot = createRoot(container)

  mounted.push(localRoot)
  const cancelReset = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  await act(async () => {
    await Promise.resolve()
    localRoot.render(
      createElement(
        'form',
        { onReset: cancelReset },
        createElement(PhoneInput, { defaultCountryValue: 'CO', defaultValue: '6015550123' })
      )
    )
  })
  const form = container.querySelector('form')
  const select = container.querySelector('select')

  if (!form || !select) throw new Error('Missing phone controls')
  await act(async () => {
    await Promise.resolve()
    select.value = 'US'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(select.value).toBe('US')
  await act(async () => {
    await Promise.resolve()
    form.reset()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  expect(select.value).toBe('US')
})

test('preserves a controlled phone value and skips onValueChange when the form resets', async () => {
  const container = document.createElement('div')

  document.body.append(container)
  const localRoot = createRoot(container)

  mounted.push(localRoot)
  const controlledValue = { country, e164: '+576015550123', isValid: true, nationalNumber: '(601) 5550123' }
  const onValueChange = vi.fn<NonNullable<Parameters<typeof PhoneInput>[0]['onValueChange']>>()

  await act(async () => {
    await Promise.resolve()
    localRoot.render(createElement('form', null, createElement(PhoneInput, { value: controlledValue, onValueChange })))
  })
  const form = container.querySelector('form')
  const input = container.querySelector('input')
  const select = container.querySelector('select')

  if (!form || !input || !select) throw new Error('Missing phone controls')
  await act(async () => {
    await Promise.resolve()
    form.reset()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  expect(input.value).toBe('(601) 5550123')
  expect(select.value).toBe('CO')
  expect(onValueChange).not.toHaveBeenCalled()
})

test('ignores a pending reset once the number control disconnects before the timer fires', async () => {
  const { container, select, input } = await mount({ defaultCountryValue: 'CO', defaultValue: '6015550123' })
  await act(async () => {
    await Promise.resolve()
    select.value = 'US'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(select.value).toBe('US')
  await act(async () => {
    await Promise.resolve()
    container.querySelector('form')?.reset()
    input.remove()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  // The browser's native reset mutates the disconnected select's DOM value directly; that is a
  // browser effect, not a React state update, so assert the React-owned presentation instead.
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+1')
  await flagSettled('US')
  expect(container.querySelector('img')?.src).toBe(getLumenPhoneFlagSource('US'))
})

test('clears a pending phone reset timer when the control unmounts', async () => {
  vi.useFakeTimers()
  const { container } = await mount({ defaultCountryValue: 'CO', defaultValue: '6015550123' })
  const form = container.querySelector('form')

  if (!form) throw new Error('Missing phone form')

  act(() => {
    form.reset()
  })
  expect(vi.getTimerCount()).toBe(1)
  act(() => {
    root?.unmount()
  })
  root = undefined
  expect(vi.getTimerCount()).toBe(0)
  expect(container.childNodes).toHaveLength(0)
})

test('only valid read-only numbers become telephone links', async () => {
  const { container } = await mount({})
  await act(async () => {
    await Promise.resolve()
    root?.render(createElement(PhoneNumber, { value: createEmptyLumenPhoneNumber(country), link: true }))
  })
  expect(container.querySelector('a')).toBeNull()
  await act(async () => {
    await Promise.resolve()
    root?.render(
      createElement(PhoneNumber, {
        value: { country, nationalNumber: '(601) 5550123', e164: '+576015550123', isValid: true },
        link: true
      })
    )
  })
  expect(container.querySelector('a')?.href).toBe('tel:+576015550123')
})

test('read-only values retain their country in native form submission', async () => {
  const { container } = await mount({ readOnly: true, defaultCountryValue: 'CO', defaultValue: '6015550123' })
  const form = container.querySelector('form')
  if (!form) throw new Error('Missing phone form')
  const data = new FormData(form)
  expect(data.get('country')).toBe('CO')
  expect(data.get('phone')).toBe('(601) 5550123')
})

test.each([false, true])('submits number and country to an external form with readOnly=%s', async readOnly => {
  const form = document.createElement('form')
  form.id = 'external-phone-form'
  const container = document.createElement('div')
  document.body.append(form, container)
  const extraRoot = createRoot(container)
  mounted.push(extraRoot)
  const props = {
    defaultCountryValue: 'CO',
    defaultValue: '6015550123',
    readOnly,
    inputProps: { form: form.id }
  }
  await act(async () => {
    await Promise.resolve()
    extraRoot.render(createElement(PhoneInput, props))
  })
  expect(new FormData(form).get('country')).toBe('CO')
  expect(new FormData(form).get('phone')).toBe('(601) 5550123')
  await act(async () => {
    await Promise.resolve()
    extraRoot.render(createElement(PhoneInput, { ...props, disabled: true }))
  })
  expect([...new FormData(form).entries()]).toEqual([])
})

const getCountryOptions = (...regionCodes: string[]) =>
  regionCodes.map(regionCode => {
    const option = getLumenPhoneCountry(regionCode)
    if (!option) throw new Error(`Missing ${regionCode} fixture`)
    return option
  })

test('countryOptions drives the picker choices, selection and submitted country', async () => {
  const { container, select } = await mount({
    countryOptions: getCountryOptions('CO', 'US'),
    defaultCountryValue: 'US',
    defaultValue: '2015550123'
  })
  expect([...select.options].map(option => option.value)).toEqual(['CO', 'US'])
  expect(select.value).toBe('US')
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+1')
  await act(async () => {
    await Promise.resolve()
    select.value = 'CO'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  const form = container.querySelector('form')
  if (!form) throw new Error('Missing phone form')
  expect(select.value).toBe('CO')
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+57')
  expect(new FormData(form).get('country')).toBe('CO')
})

test('countryOptions falls back to its first country when the default is not offered', async () => {
  const { select } = await mount({ countryOptions: getCountryOptions('CO', 'US'), defaultCountryValue: 'FR' })
  expect([...select.options].map(option => option.value)).toEqual(['CO', 'US'])
  expect(select.value).toBe('CO')
})

const renderPhoneInput = async (props: Parameters<typeof PhoneInput>[0]) => {
  await act(async () => {
    await Promise.resolve()
    root?.render(createElement('form', null, createElement(PhoneInput, props)))
  })
}

test.each([
  { defaultCountryValue: 'CO', nextOptions: ['FR', 'CO'], expected: 'CO', callingCode: '+57' },
  { defaultCountryValue: 'US', nextOptions: ['FR', 'CO'], expected: 'FR', callingCode: '+33' }
])(
  'countryOptions rerender dropping the selected country falls back to $expected',
  async ({ defaultCountryValue, nextOptions, expected, callingCode }) => {
    const onValueChange = vi.fn<NonNullable<Parameters<typeof PhoneInput>[0]['onValueChange']>>()
    const props = { countryOptions: getCountryOptions('CO', 'US', 'FR'), defaultCountryValue, onValueChange }
    const { container, select } = await mount(props)
    await act(async () => {
      await Promise.resolve()
      select.value = 'US'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(select.value).toBe('US')
    onValueChange.mockClear()
    await renderPhoneInput({ ...props, countryOptions: getCountryOptions(...nextOptions) })
    const form = container.querySelector('form')
    if (!form) throw new Error('Missing phone form')
    expect([...select.options].map(option => option.value)).toEqual(nextOptions)
    expect(select.value).toBe(expected)
    expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe(callingCode)
    await flagSettled(expected)
    expect(container.querySelector('img')?.src).toBe(getLumenPhoneFlagSource(expected))
    expect(new FormData(form).get('country')).toBe(expected)
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(onValueChange.mock.lastCall?.[0].country.regionCode).toBe(expected)
    await renderPhoneInput({ ...props, countryOptions: getCountryOptions(...nextOptions, 'US') })
    expect(select.value).toBe(expected)
    expect(onValueChange).toHaveBeenCalledTimes(1)
  }
)

test('countryOptions dropping the selected country submits the fallback while read-only', async () => {
  const props = { countryOptions: getCountryOptions('CO', 'US'), defaultCountryValue: 'US', readOnly: true }
  const { container } = await mount(props)
  const form = container.querySelector('form')
  if (!form) throw new Error('Missing phone form')
  expect(new FormData(form).get('country')).toBe('US')
  await renderPhoneInput({ ...props, countryOptions: getCountryOptions('CO') })
  expect(new FormData(form).get('country')).toBe('CO')
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+57')
})

test('countryOptions rerender keeping the selected country leaves the selection unchanged', async () => {
  const onValueChange = vi.fn<NonNullable<Parameters<typeof PhoneInput>[0]['onValueChange']>>()
  const props = {
    countryOptions: getCountryOptions('CO', 'US', 'FR'),
    defaultCountryValue: 'CO',
    defaultValue: '2015550123',
    onValueChange
  }
  const { container, input, select } = await mount(props)
  await act(async () => {
    await Promise.resolve()
    select.value = 'US'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  const enteredNumber = input.value
  onValueChange.mockClear()
  await renderPhoneInput({ ...props, countryOptions: getCountryOptions('US', 'FR') })
  const form = container.querySelector('form')
  if (!form) throw new Error('Missing phone form')
  expect(select.value).toBe('US')
  expect(input.value).toBe(enteredNumber)
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+1')
  expect(new FormData(form).get('country')).toBe('US')
  expect(onValueChange).not.toHaveBeenCalled()
})

test('countryOptions dropping a controlled country reports the fallback without overriding the value', async () => {
  const us = getLumenPhoneCountry('US')
  if (!us) throw new Error('Missing US fixture')
  const onValueChange = vi.fn<NonNullable<Parameters<typeof PhoneInput>[0]['onValueChange']>>()
  const props = {
    countryOptions: getCountryOptions('CO', 'US'),
    defaultCountryValue: 'CO',
    onValueChange,
    value: createEmptyLumenPhoneNumber(us)
  }
  const { container, select } = await mount(props)
  expect(select.value).toBe('US')
  await renderPhoneInput({ ...props, countryOptions: getCountryOptions('FR', 'CO') })
  expect(select.value).toBe('CO')
  expect(container.querySelector('.ui-phone-input__selection')?.textContent).toBe('+57')
  expect(onValueChange).toHaveBeenCalledTimes(1)
  expect(onValueChange.mock.lastCall?.[0].country.regionCode).toBe('CO')
  // The consumer ignored the callback; re-rendering the same stale value must not notify again.
  await renderPhoneInput({ ...props, countryOptions: getCountryOptions('FR', 'CO') })
  expect(onValueChange).toHaveBeenCalledTimes(1)
})

test('countryOptions keeps the selected country when locking an external form', async () => {
  const form = document.createElement('form')
  form.id = 'options-readonly-phone-form'
  const container = document.createElement('div')
  document.body.append(form, container)
  const extraRoot = createRoot(container)
  mounted.push(extraRoot)
  const props = {
    countryOptions: getCountryOptions('CO', 'US'),
    defaultCountryValue: 'CO',
    defaultValue: '6015550123',
    inputProps: { form: form.id }
  }
  await act(async () => {
    await Promise.resolve()
    extraRoot.render(createElement(PhoneInput, props))
  })
  const select = container.querySelector('select')
  if (!select) throw new Error('Missing phone picker')
  await act(async () => {
    await Promise.resolve()
    select.value = 'US'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await act(async () => {
    await Promise.resolve()
    extraRoot.render(createElement(PhoneInput, { ...props, readOnly: true }))
  })
  expect(new FormData(form).get('country')).toBe('US')
  await act(async () => {
    form.reset()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  expect(new FormData(form).get('country')).toBe('CO')
  await act(async () => {
    await Promise.resolve()
    extraRoot.render(createElement(PhoneInput, { ...props, readOnly: true, disabled: true }))
  })
  expect([...new FormData(form).entries()]).toEqual([])
})

test('clears a US area code with three Backspaces', async () => {
  const { input } = await mount({ defaultCountryValue: 'US' })
  await flagSettled('US')

  const edit = async (value: string, inputType: string) => {
    await act(async () => {
      // Simulate a browser edit without updating React's value tracker first.
      Reflect.set(HTMLInputElement.prototype, 'value', value, input)
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }))
      await Promise.resolve()
    })
  }

  for (const digit of '213') await edit(input.value + digit, 'insertText')
  expect(input.value).toBe('(213)')
  for (const expected of ['21', '2', '']) {
    await edit(input.value.slice(0, -1), 'deleteContentBackward')
    expect(input.value).toBe(expected)
  }
})

test('keeps consecutive Backspaces beside the edited area code', async () => {
  const { input } = await mount({ defaultCountryValue: 'US', defaultValue: '2135550123' })
  await flagSettled('US')
  input.focus()
  input.setSelectionRange(5, 5)
  for (const digits of ['215550123', '25550123']) {
    await act(async () => {
      const caret = input.selectionStart ?? 0
      Reflect.set(
        HTMLInputElement.prototype,
        'value',
        input.value.slice(0, caret - 1) + input.value.slice(caret),
        input
      )
      input.setSelectionRange(caret - 1, caret - 1)
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }))
      await Promise.resolve()
    })
    expect(input.value.replaceAll(/\D/gu, '')).toBe(digits)
  }
})
