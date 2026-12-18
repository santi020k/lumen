import { describe, expect, test as it, test, vi } from 'vitest'

import {
  createEmptyLumenPhoneNumber,
  getLumenPhoneCountries,
  getLumenPhoneCountry,
  resolveLumenPhoneNumber,
  sanitizeLumenPhoneInput
} from './phone.js'

const colombia = getLumenPhoneCountry('CO', { locale: 'en-US' })

if (!colombia) throw new Error('Expected Colombia phone metadata')

describe('phone contracts', () => {
  it('provides localized country metadata and calling codes', () => {
    expect(colombia).toMatchObject({
      callingCode: '+57',
      displayName: 'Colombia',
      flag: '🇨🇴',
      regionCode: 'CO'
    })
    expect(getLumenPhoneCountries({ locale: 'en-US' }).length).toBeGreaterThan(200)
  })

  it('formats valid national numbers and returns E.164', () => {
    expect(resolveLumenPhoneNumber(colombia, '6015550123', { locale: 'en-US' })).toMatchObject({
      country: { regionCode: 'CO' },
      e164: '+576015550123',
      isValid: true,
      nationalNumber: '(601) 5550123'
    })
  })

  it('keeps incomplete numbers editable without returning E.164', () => {
    const number = resolveLumenPhoneNumber(colombia, '60155')

    expect(number.isValid).toBe(false)
    expect(number.e164).toBeNull()
    expect(number.nationalNumber.replaceAll(/\D/g, '')).toBe('60155')
  })

  it('detects the country when an international number is pasted', () => {
    expect(resolveLumenPhoneNumber(colombia, '+1 212 555 0123', { locale: 'en-US' })).toMatchObject({
      country: { callingCode: '+1', regionCode: 'US' },
      e164: '+12125550123',
      isValid: true,
      nationalNumber: '(212) 555-0123'
    })
  })

  it('sanitizes input linearly and exposes an empty controlled value', () => {
    expect(sanitizeLumenPhoneInput(' +57 (601) 555-0123 ext. 9 ')).toBe('+5760155501239')
    expect(createEmptyLumenPhoneNumber(colombia)).toEqual({
      country: colombia,
      e164: null,
      isValid: false,
      nationalNumber: ''
    })
    expect(getLumenPhoneCountry('ZZ')).toBeNull()
  })
})

test('bundles artwork for every supported phone country with a safe fallback', async () => {
  const { getLumenPhoneFlag } = await import('./phone.js')
  const { getLumenPhoneFlagSource } = await import('./phone-flag-sources.js')
  const { hasLumenPhoneFlag, loadLumenPhoneFlagSource } = await import('./phone-flags.js')

  for (const country of getLumenPhoneCountries()) {
    const eager = getLumenPhoneFlagSource(country.regionCode)

    expect(eager).toMatch(/^data:image\/png;base64,/)
    expect(hasLumenPhoneFlag(country.regionCode)).toBe(true)
    expect(await loadLumenPhoneFlagSource(country.regionCode)).toBe(eager)
  }

  expect(getLumenPhoneFlagSource('co')).toBe(getLumenPhoneFlagSource('CO'))
  expect(await loadLumenPhoneFlagSource('co')).toBe(getLumenPhoneFlagSource('CO'))

  for (const unsafe of ['../../secret', 'constructor', '__proto__', 'toString', '']) {
    expect(getLumenPhoneFlagSource(unsafe)).toBeNull()
    expect(hasLumenPhoneFlag(unsafe)).toBe(false)
    expect(await loadLumenPhoneFlagSource(unsafe)).toBeNull()
  }

  expect(getLumenPhoneFlag('12')).toBe('')
})

test('reuses one pending flag request per region', async () => {
  const { loadLumenPhoneFlagSource } = await import('./phone-flags.js')

  expect(loadLumenPhoneFlagSource('br')).toBe(loadLumenPhoneFlagSource('BR'))
  expect(await loadLumenPhoneFlagSource('BR')).toMatch(/^data:image\/png;base64,/)
})

test('reads a flag synchronously only once it has loaded', async () => {
  vi.resetModules()

  const { getLoadedLumenPhoneFlagSource, loadLumenPhoneFlagSource } = await import('./phone-flags.js')

  expect(getLoadedLumenPhoneFlagSource('pe')).toBeNull()

  const source = await loadLumenPhoneFlagSource('pe')

  expect(source).toMatch(/^data:image\/png;base64,/)
  expect(getLoadedLumenPhoneFlagSource('PE')).toBe(source)
  expect(getLoadedLumenPhoneFlagSource('constructor')).toBeNull()
})

test('keeps phone helpers and flag artwork out of the root entry', async () => {
  const root: Record<string, unknown> = await import('./index.js')

  for (const name of [
    'getLoadedLumenPhoneFlagSource',
    'getLumenPhoneCountry',
    'getLumenPhoneFlagSource',
    'loadLumenPhoneFlagSource',
    'resolveLumenPhoneNumber'
  ]) {
    expect(root).not.toHaveProperty(name)
  }
})

test.each(['en_US', 'en--US', ['en_US']])(
  'getLumenPhoneCountries falls back safely when locale tag %j is malformed',
  locale => {
    const countries = getLumenPhoneCountries({ locale })
    const englishCollator = new Intl.Collator('en')
    const names = countries.map(country => country.displayName)

    expect(countries.length).toBeGreaterThan(200)
    expect(countries.every(country => country.displayName === country.regionCode)).toBe(true)
    expect(names).toEqual([...names].sort((left, right) => englishCollator.compare(left, right)))
  }
)
