import { describe, expect, test as it, test, vi } from 'vitest'

import {
  createEmptyLumenPhoneNumber,
  getLumenPhoneCaret,
  getLumenPhoneCountries,
  getLumenPhoneCountry,
  getLumenPhoneFlag,
  resolveLumenPhoneBackspace,
  resolveLumenPhoneNumber,
  sanitizeLumenPhoneInput
} from './phone.js'
import { getLumenPhoneFlagSource } from './phone-flag-sources.js'
import { hasLumenPhoneFlag, loadLumenPhoneFlagSource } from './phone-flags.js'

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

  it('lets Backspace remove formatting together with the digit before it', () => {
    const unitedStates = getLumenPhoneCountry('US')

    if (!unitedStates) throw new Error('Expected United States phone metadata')

    let value = resolveLumenPhoneNumber(unitedStates, '213').nationalNumber

    expect(value).toBe('(213)')

    // The browser removes one character before the caret; the field then reformats.
    for (const expected of ['21', '2', '']) {
      const deleted = value.slice(0, -1)
      const edit = resolveLumenPhoneBackspace(value, deleted, deleted.length)

      value = resolveLumenPhoneNumber(unitedStates, edit?.value ?? deleted).nationalNumber
      expect(value).toBe(expected)
    }

    expect(resolveLumenPhoneBackspace('(213)', '(213', 4)).toEqual({ caret: 3, value: '(21' })
    expect(resolveLumenPhoneBackspace('(213) 5', '(213)5', 5)).toEqual({ caret: 3, value: '(21)5' })
    expect(resolveLumenPhoneBackspace('(213) 5', '(213) ', 6)).toBeNull()
    expect(resolveLumenPhoneBackspace('(21', '(213', 4)).toBeNull()
    expect(resolveLumenPhoneBackspace('(', '', 0)).toBeNull()
  })

  it('keeps the caret after the same digits when a number is reformatted', () => {
    expect(getLumenPhoneCaret('(21)5', 3, '(215)')).toBe(3)
    expect(getLumenPhoneCaret('+1213', 2, '+1 213')).toBe(2)
    expect(getLumenPhoneCaret('2135', 4, '(213) 5')).toBe(7)
    expect(getLumenPhoneCaret('(213)', 0, '(213)')).toBe(0)
  })
})

test.each(getLumenPhoneCountries())(
  'bundles matching lazy and eager flag artwork for $regionCode',
  async ({ regionCode }) => {
    const eager = getLumenPhoneFlagSource(regionCode)

    expect(eager).toMatch(/^data:image\/png;base64,/)
    expect(hasLumenPhoneFlag(regionCode)).toBe(true)
    expect(await loadLumenPhoneFlagSource(regionCode)).toBe(eager)
  }
)

test('normalizes phone flag region codes and falls back safely', async () => {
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
  expect(loadLumenPhoneFlagSource('br')).toBe(loadLumenPhoneFlagSource('BR'))
  expect(await loadLumenPhoneFlagSource('BR')).toMatch(/^data:image\/png;base64,/)
})

test('reads a flag synchronously only once it has loaded', async () => {
  vi.resetModules()

  const { getLoadedLumenPhoneFlagSource, loadLumenPhoneFlagSource: loadFreshFlag } = await import('./phone-flags.js')

  expect(getLoadedLumenPhoneFlagSource('pe')).toBeNull()

  const source = await loadFreshFlag('pe')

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
