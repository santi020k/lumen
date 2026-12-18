import { getCountries, getCountryCallingCode } from 'libphonenumber-js/max'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { lumenPhoneCallingCodes } from './phone-countries.generated.js'

afterEach(() => {
  vi.doUnmock('./phone.js')
  vi.doUnmock('libphonenumber-js/max')
  vi.resetModules()
})

describe('phone countries without the engine', () => {
  it('lists the regions and calling codes libphonenumber-js supports', () => {
    expect(Object.keys(lumenPhoneCallingCodes)).toEqual([...getCountries()].sort())

    for (const region of getCountries()) {
      expect(lumenPhoneCallingCodes[region]).toBe(getCountryCallingCode(region))
    }
  })

  it('describes countries as the engine does', async () => {
    const { getLumenPhoneCountries, getLumenPhoneCountry } = await import('./phone-loader.js')

    expect(getLumenPhoneCountry('co', { locale: 'en' })).toEqual({
      callingCode: '+57',
      displayName: 'Colombia',
      flag: '🇨🇴',
      pickerLabel: '🇨🇴 Colombia (+57)',
      regionCode: 'CO'
    })
    expect(getLumenPhoneCountry('ZZ')).toBeNull()
    expect(getLumenPhoneCountry('toString')).toBeNull()
    expect(getLumenPhoneCountry('__proto__')).toBeNull()
    expect(getLumenPhoneCountries({ locale: 'en' })).toHaveLength(getCountries().length)
  })

  it('lists and formats without loading libphonenumber-js', async () => {
    vi.doMock('libphonenumber-js/max', () => {
      throw new Error('The phone engine loaded')
    })

    const { createEmptyLumenPhoneNumber, formatLumenPhoneNumber, getLumenPhoneCountry, getLoadedLumenPhoneEngine } =
      await import('./phone-loader.js')
    const colombia = getLumenPhoneCountry('CO')

    if (!colombia) throw new Error('Expected Colombia')

    expect(formatLumenPhoneNumber({ ...createEmptyLumenPhoneNumber(colombia), nationalNumber: '601 555' })).toBe(
      '601 555'
    )
    expect(getLoadedLumenPhoneEngine()).toBeNull()
  })
})

describe('phone engine loading', () => {
  it('shares one request and returns the loaded engine at once afterwards', async () => {
    const { getLoadedLumenPhoneEngine, getLumenPhoneCountry, loadLumenPhoneEngine } = await import('./phone-loader.js')
    const { resolveLumenPhoneNumber } = await import('./phone.js')

    expect(getLoadedLumenPhoneEngine()).toBeNull()

    const first = loadLumenPhoneEngine()

    expect(loadLumenPhoneEngine()).toBe(first)

    const engine = await first
    const colombia = getLumenPhoneCountry('CO')

    if (!engine || !colombia) throw new Error('Expected the phone engine and Colombia')

    expect(getLoadedLumenPhoneEngine()).toBe(engine)
    expect(engine.resolveLumenPhoneNumber(colombia, '601 555 0123')).toEqual(
      resolveLumenPhoneNumber(colombia, '601 555 0123')
    )
  })

  it('resolves null when the engine fails to load, and a later call retries', async () => {
    let failing = true

    vi.doMock('./phone.js', async importOriginal => {
      if (failing) throw new Error('offline')

      return importOriginal()
    })

    const { getLoadedLumenPhoneEngine, loadLumenPhoneEngine } = await import('./phone-loader.js')
    const [first, second] = await Promise.all([loadLumenPhoneEngine(), loadLumenPhoneEngine()])

    expect(first).toBeNull()
    expect(second).toBeNull()
    expect(getLoadedLumenPhoneEngine()).toBeNull()

    failing = false
    vi.resetModules()

    const engine = await loadLumenPhoneEngine()

    expect(engine).not.toBeNull()
    expect(getLoadedLumenPhoneEngine()).toBe(engine)
  })
})
