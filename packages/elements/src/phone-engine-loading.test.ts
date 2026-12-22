import { getLumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'
import type { LumenPhoneEngine } from '@santi020k/lumen-core/phone-loader'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { defineLumenPhoneElements } from './phone-elements.js'

// Like core, the engine is recorded before its request settles, and one request is shared while it
// loads. Each request waits until the test settles it.
const phoneEngine = vi.hoisted(() => ({
  loaded: null as LumenPhoneEngine | null,
  pending: undefined as
    | { promise: Promise<LumenPhoneEngine | null>; resolve: (engine: LumenPhoneEngine | null) => void }
    | undefined,
  requests: 0
}))

vi.mock('@santi020k/lumen-core/phone-loader', async () => ({
  ...(await import('@santi020k/lumen-core/phone')),
  getLoadedLumenPhoneEngine: () => phoneEngine.loaded,
  loadLumenPhoneEngine: () => {
    if (phoneEngine.loaded) return Promise.resolve(phoneEngine.loaded)

    if (phoneEngine.pending) return phoneEngine.pending.promise

    phoneEngine.requests += 1

    let settleRequest: (engine: LumenPhoneEngine | null) => void = () => undefined
    const promise = new Promise<LumenPhoneEngine | null>(resolve => {
      settleRequest = resolve
    })

    phoneEngine.pending = { promise, resolve: settleRequest }

    return promise
  }
}))

defineLumenPhoneElements()

const engine: LumenPhoneEngine = { resolveLumenPhoneNumber }
const colombia = getLumenPhoneCountry('CO')

if (!colombia) throw new Error('Missing phone fixture country')

const settleEngine = async (loaded: LumenPhoneEngine | null) => {
  const pending = phoneEngine.pending

  if (!pending) throw new Error('No pending phone engine request')

  phoneEngine.pending = undefined
  phoneEngine.loaded = loaded
  pending.resolve(loaded)
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

const mountInput = () => {
  const host = document.createElement('lumen-phone-input')

  host.setAttribute('country', 'CO')
  document.body.append(host)

  const input = host.querySelector('input')
  const select = host.querySelector('select')

  if (!input || !select) throw new Error('Missing phone controls')

  return { host, input, select }
}

const type = (input: HTMLInputElement, text: string) => {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

beforeEach(() => {
  phoneEngine.loaded = null
  phoneEngine.pending = undefined
  phoneEngine.requests = 0
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('phone elements before the phone engine loads', () => {
  it('a phone input accepts input and countries, then validates once the engine arrives', async () => {
    const { host, input, select } = mountInput()
    const changes: unknown[] = []

    host.addEventListener('ui:phone-change', event => {
      changes.push((event as CustomEvent).detail)
    })

    type(input, '3')
    type(input, '601 555 0123')

    expect(phoneEngine.requests).toBe(1)
    expect(input.validity.customError).toBe(false)
    expect(host.dataset.valid).toBeUndefined()
    expect(changes).toEqual([])

    select.value = 'US'
    select.dispatchEvent(new Event('change', { bubbles: true }))

    expect(host.querySelector('[data-ui-phone-code]')?.textContent).toBe('+1')

    select.value = 'CO'
    select.dispatchEvent(new Event('change', { bubbles: true }))

    await settleEngine(engine)

    expect(host.dataset.e164).toBe('+576015550123')
    expect(host.dataset.valid).toBe('true')
    expect(input.value).toBe(resolveLumenPhoneNumber(colombia, '6015550123').nationalNumber)
    expect(changes).toHaveLength(1)

    type(input, '601')

    expect(input.validity.customError).toBe(true)
    expect(changes).toHaveLength(2)
  })

  it('a failed load leaves the input unvalidated, and the next edit asks again', async () => {
    const { host, input } = mountInput()

    await settleEngine(null)

    type(input, '601')

    expect(input.validity.customError).toBe(false)
    expect(host.dataset.valid).toBeUndefined()
    expect(phoneEngine.requests).toBe(2)

    await settleEngine(engine)

    expect(input.validity.customError).toBe(true)
    expect(host.dataset.valid).toBe('false')
  })

  it('honors application errors while the engine is pending and after a failed load', async () => {
    const { host, input } = mountInput()
    const error = host.querySelector<HTMLElement>('[role="alert"]')
    const message = 'This number is already in use.'

    if (!error) throw new Error('Missing phone error')

    host.setAttribute('aria-describedby', 'hint')
    host.setAttribute('error-message', message)
    type(input, '601 555 0123')

    expect(input.checkValidity()).toBe(false)
    expect(input.validationMessage).toBe(message)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-errormessage')).toBe(error.id)
    expect(input.getAttribute('aria-describedby')).toBe(`hint ${error.id}`)
    expect(error.textContent).toBe(message)
    expect(error.hidden).toBe(false)
    expect(host.dataset.valid).toBeUndefined()

    await settleEngine(null)
    expect(input.validationMessage).toBe(message)

    host.removeAttribute('error-message')
    expect(input.checkValidity()).toBe(true)
    expect(input.getAttribute('aria-invalid')).toBe('false')
    expect(input.hasAttribute('aria-errormessage')).toBe(false)
    expect(input.getAttribute('aria-describedby')).toBe('hint')
    expect(error.hidden).toBe(true)

    host.setAttribute('error-message', message)
    await settleEngine(engine)
    expect(host.dataset.valid).toBe('true')
    expect(input.validationMessage).toBe(message)
  })

  it('a phone number shows the number as written, then formats it', async () => {
    const number = document.createElement('lumen-phone-number')

    number.setAttribute('country', 'CO')
    number.setAttribute('value', ' 601 555 0123 ')
    number.setAttribute('link', '')
    document.body.append(number)

    expect(number.querySelector('lumen-country-flag + span')?.textContent).toBe('6015550123')
    expect(number.querySelector('a')).toBeNull()

    await settleEngine(engine)

    expect(number.querySelector('a')?.getAttribute('href')).toBe('tel:+576015550123')
    expect(number.querySelector('lumen-country-flag + span')?.textContent).toBe('+576015550123')
  })
})
