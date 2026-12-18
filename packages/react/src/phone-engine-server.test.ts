import { getLumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'
import type { LumenPhoneEngine } from '@santi020k/lumen-core/phone-loader'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { prerender } from 'react-dom/static'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { PhoneInput } from './components.js'

// Like core, the engine is recorded before its request settles, and one request is shared while it
// loads. Each request waits until the test loads the engine.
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

const loadEngine = () => {
  phoneEngine.loaded = engine
  phoneEngine.pending?.resolve(engine)
  phoneEngine.pending = undefined
}

afterEach(() => {
  // Settle anything left waiting, then start the next test without the engine.
  loadEngine()
  phoneEngine.loaded = null
})

describe('PhoneInput server rendering', () => {
  it('streaming waits for the phone engine and sends the formatted number', async () => {
    const rendering = prerender(createElement(PhoneInput, { defaultCountryValue: 'CO', defaultValue: '6015550123' }))

    await vi.waitFor(() => {
      expect(phoneEngine.pending).toBeDefined()
    })

    loadEngine()

    const { prelude } = await rendering
    const markup = await new Response(prelude).text()

    expect(markup).toContain(`value="${resolveLumenPhoneNumber(colombia, '6015550123').nationalNumber}"`)
  })

  it('a render that does not wait sends the number as typed, without validation', () => {
    const markup = renderToStaticMarkup(
      createElement(PhoneInput, { defaultCountryValue: 'CO', defaultValue: '601 555 01' })
    )

    expect(markup).toContain('value="60155501"')
    expect(markup).not.toContain('aria-invalid')
    expect(markup).not.toContain('role="alert"')
  })

  it('a server that loaded the engine renders it without waiting', () => {
    loadEngine()

    const markup = renderToStaticMarkup(
      createElement(PhoneInput, { defaultCountryValue: 'CO', defaultValue: '601 555' })
    )

    expect(markup).toContain('aria-invalid="true"')
    expect(markup).toContain('role="alert"')
  })
})
