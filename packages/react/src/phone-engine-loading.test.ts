// @vitest-environment jsdom

import { createEmptyLumenPhoneNumber, getLumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'
import type { LumenPhoneEngine } from '@santi020k/lumen-core/phone-loader'
import { act, createElement, useState } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { PhoneInput } from './components.js'

// Like core, the engine is recorded before its request settles, and one request is shared while it
// loads. Each request waits until the test settles it.
const phoneEngine = vi.hoisted(() => ({
  loaded: null as LumenPhoneEngine | null,
  pending: undefined as
    | { promise: Promise<LumenPhoneEngine | null>; resolve: (engine: LumenPhoneEngine | null) => void }
    | undefined
}))

vi.mock('@santi020k/lumen-core/phone-loader', async () => ({
  ...(await import('@santi020k/lumen-core/phone')),
  getLoadedLumenPhoneEngine: () => phoneEngine.loaded,
  loadLumenPhoneEngine: () => {
    if (phoneEngine.loaded) return Promise.resolve(phoneEngine.loaded)

    if (phoneEngine.pending) return phoneEngine.pending.promise

    let settleRequest: (engine: LumenPhoneEngine | null) => void = () => undefined
    const promise = new Promise<LumenPhoneEngine | null>(resolve => {
      settleRequest = resolve
    })

    phoneEngine.pending = { promise, resolve: settleRequest }

    return promise
  }
}))

const engine: LumenPhoneEngine = { resolveLumenPhoneNumber }
const colombia = getLumenPhoneCountry('CO')

if (!colombia) throw new Error('Missing phone fixture country')

const formatted = resolveLumenPhoneNumber(colombia, '6015550123')
const empty = createEmptyLumenPhoneNumber(colombia)

const settleEngine = async (loaded: LumenPhoneEngine | null) => {
  const pending = phoneEngine.pending

  if (!pending) throw new Error('No pending phone engine request')

  phoneEngine.pending = undefined
  phoneEngine.loaded = loaded

  await act(async () => {
    pending.resolve(loaded)
    await pending.promise
    // React retries once the request it waited on settles, a few microtasks later.
    await new Promise(resolve => {
      setTimeout(resolve, 0)
    })
  })
}

const typeInto = async (input: HTMLInputElement, text: string) => {
  await act(async () => {
    await Promise.resolve()
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const requireInput = (container: HTMLElement): HTMLInputElement => {
  const input = container.querySelector<HTMLInputElement>('.ui-phone-input__number')

  if (!input) throw new Error('Missing phone number input')

  return input
}

let root: Root | undefined

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  phoneEngine.loaded = null
  phoneEngine.pending = undefined
})

afterEach(async () => {
  await act(async () => {
    await Promise.resolve()
    root?.unmount()
  })
  root = undefined
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

interface ControlledPhoneProps {
  replacement?: typeof empty | undefined
  onValueChange: (next: typeof empty) => void
}

const ControlledPhone = ({ replacement, onValueChange }: ControlledPhoneProps) => {
  const [value, setValue] = useState(empty)

  return createElement(PhoneInput, {
    value,
    onValueChange: next => {
      onValueChange(next)
      setValue(replacement ?? { ...next, country: { ...next.country } })
    }
  })
}

describe('PhoneInput phone engine loading', () => {
  it('hydration waits for the engine and keeps the server markup without React errors', async () => {
    const errors = vi.spyOn(console, 'error')
    const onValueChange = vi.fn()
    const element = createElement(PhoneInput, { defaultCountryValue: 'CO', defaultValue: '6015550123', onValueChange })
    const container = document.createElement('div')

    phoneEngine.loaded = engine
    container.innerHTML = renderToString(element)
    document.body.append(container)

    const input = requireInput(container)

    expect(input.value).toBe(formatted.nationalNumber)

    // The browser hasn't loaded the engine the server used.
    phoneEngine.loaded = null

    const recoverableErrors: unknown[] = []

    await act(async () => {
      await Promise.resolve()
      root = hydrateRoot(container, element, {
        onRecoverableError: error => {
          recoverableErrors.push(error)
        }
      })
    })

    expect(phoneEngine.pending).toBeDefined()
    expect(requireInput(container)).toBe(input)
    expect(input.value).toBe(formatted.nationalNumber)

    await settleEngine(engine)

    expect(recoverableErrors).toEqual([])
    expect(errors).not.toHaveBeenCalled()
    expect(requireInput(container)).toBe(input)

    await typeInto(input, '+57 601 555 0124')

    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ e164: '+576015550124', isValid: true }))
  })

  it('a browser render accepts input before the engine loads, then validates it', async () => {
    const onValueChange = vi.fn()
    const container = document.createElement('div')

    document.body.append(container)

    await act(async () => {
      await Promise.resolve()
      root = createRoot(container)
      root.render(createElement(PhoneInput, { defaultCountryValue: 'CO', onValueChange }))
    })

    const input = requireInput(container)

    expect(phoneEngine.pending).toBeDefined()

    await typeInto(input, '601 555-0123')

    expect(input.value).toBe('6015550123')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(input.validationMessage).toBe('')
    expect(container.querySelector('[role="alert"]')).toBeNull()
    expect(onValueChange).toHaveBeenLastCalledWith({
      country: colombia,
      e164: null,
      isValid: false,
      nationalNumber: '6015550123'
    })

    await settleEngine(engine)

    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ e164: '+576015550123', isValid: true }))
    expect(input.value).toBe(formatted.nationalNumber)

    await typeInto(input, '601 555')

    expect(container.querySelector('[role="alert"]')?.textContent).toBe('Enter a complete phone number.')
  })

  it.each([false, true])('validates a copied edit once unless the form replaces it (replace=%s)', async replace => {
    const onValueChange = vi.fn()
    const container = document.createElement('div')
    const replacement = { ...empty, nationalNumber: '123' }

    document.body.append(container)
    await act(async () => {
      await Promise.resolve()
      root = createRoot(container)
      root.render(createElement(ControlledPhone, { onValueChange, replacement: replace ? replacement : undefined }))
    })

    const input = requireInput(container)

    await typeInto(input, '601 555-0123')
    const typed = { ...empty, nationalNumber: '6015550123' }

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(typed)

    await settleEngine(engine)

    expect(onValueChange.mock.calls).toEqual(replace ? [[typed]] : [[typed], [formatted]])
    expect(input.value).toBe(replace ? replacement.nationalNumber : formatted.nationalNumber)
  })

  it('a failed engine load leaves the input usable without validation, and a remount retries', async () => {
    const container = document.createElement('div')

    document.body.append(container)

    await act(async () => {
      await Promise.resolve()
      root = createRoot(container)
      root.render(createElement(PhoneInput, { defaultCountryValue: 'CO', defaultValue: '601 555' }))
    })

    await settleEngine(null)

    const input = requireInput(container)

    expect(input.value).toBe('601555')
    expect(container.querySelector('[role="alert"]')).toBeNull()

    await typeInto(input, '601 555 01')

    expect(input.value).toBe('60155501')
    expect(container.querySelector('[role="alert"]')).toBeNull()

    await act(async () => {
      await Promise.resolve()
      root?.render(createElement('div'))
    })
    await act(async () => {
      await Promise.resolve()
      root?.render(createElement(PhoneInput, { defaultCountryValue: 'CO' }))
    })

    expect(phoneEngine.pending).toBeDefined()
  })
})
