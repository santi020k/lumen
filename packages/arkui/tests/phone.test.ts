import { describe, expect, test as it } from 'vitest'

import {
  lumenChangePhoneCountry,
  lumenEmptyPhoneNumber,
  lumenPhoneCountries,
  lumenResolvePhoneInput,
  lumenSanitizePhone
} from '../src/main/ets/components/Phone'
import { lumenPhoneMetadataSourceVersion } from '../src/main/ets/phone/PhoneMetadata.generated'

describe('metadata-backed phone input', () => {
  it('exposes maintained country codes and pinned metadata provenance', () => {
    expect(lumenPhoneCountries().length).toBeGreaterThan(200)
    expect(lumenPhoneCountries(['co', 'US']).map(country => country.regionCode)).toEqual(['CO', 'US'])
    expect(lumenPhoneMetadataSourceVersion).toBe('1.13.17')
    expect(() => lumenPhoneCountries(['ZZ'])).toThrow(RangeError)
    expect(() => lumenEmptyPhoneNumber('ZZ')).toThrow(RangeError)
  })

  it('matches the shared national and international phone contracts', () => {
    expect(lumenResolvePhoneInput('CO', '6015550123')).toMatchObject({
      country: { regionCode: 'CO', callingCode: '+57' },
      nationalNumber: '(601) 5550123',
      e164: '+576015550123',
      isValid: true
    })
    expect(lumenResolvePhoneInput('CO', '+1 212 555 0123')).toMatchObject({
      country: { regionCode: 'US', callingCode: '+1' },
      nationalNumber: '(212) 555-0123',
      e164: '+12125550123',
      isValid: true
    })
    expect(lumenResolvePhoneInput('GB', '02071838750')).toMatchObject({
      country: { regionCode: 'GB' },
      nationalNumber: '020 7183 8750',
      e164: '+442071838750',
      isValid: true
    })
  })

  it('retains incomplete and invalid drafts without generating E.164', () => {
    expect(lumenResolvePhoneInput('CO', '60155')).toMatchObject({ nationalNumber: '60155', e164: null, isValid: false })
    expect(lumenResolvePhoneInput('CO', '+')).toMatchObject({ nationalNumber: '+', e164: null, isValid: false })
    expect(lumenResolvePhoneInput('CO', '+4')).toMatchObject({ nationalNumber: '+4', e164: null, isValid: false })
    expect(lumenResolvePhoneInput('CO', '')).toEqual(lumenEmptyPhoneNumber())
    expect(lumenResolvePhoneInput('US', '0000000000').isValid).toBe(false)
  })

  it('keeps explicit country changes and allowed-country boundaries', () => {
    expect(lumenResolvePhoneInput('US', '+442071838750', ['US']).country.regionCode).toBe('US')
    expect(lumenResolvePhoneInput('US', '60155', ['CO']).country.regionCode).toBe('CO')
    const draft = lumenResolvePhoneInput('CO', '60155')
    expect(lumenChangePhoneCountry(draft, 'US')).toMatchObject({
      country: { regionCode: 'US' },
      nationalNumber: '60155',
      isValid: false
    })
    expect(draft.country.regionCode).toBe('CO')
  })

  it('never relabels an excluded international calling code as the selected country', () => {
    const input = '+1 (301) 555-1234'
    // Those national digits are also a valid Colombian mobile number, so a country-only assertion is insufficient.
    expect(lumenResolvePhoneInput('CO', '3015551234', ['CO'])).toMatchObject({ e164: '+573015551234', isValid: true })
    const restricted = lumenResolvePhoneInput('CO', input, ['CO'])
    expect(restricted).toMatchObject({
      country: { regionCode: 'CO', callingCode: '+57' },
      nationalNumber: input,
      e164: null,
      isValid: false
    })
    expect(lumenResolvePhoneInput('CO', '+13015551234', ['CO'])).toMatchObject({
      nationalNumber: '+13015551234',
      e164: null,
      isValid: false
    })
    expect(lumenResolvePhoneInput('US', '+442071838750', ['US'])).toMatchObject({
      nationalNumber: '+442071838750',
      e164: null,
      isValid: false
    })
  })

  it('preserves blocked international drafts across explicit country changes until the prefix is allowed', () => {
    const input = '+13015551234'
    const restricted = lumenResolvePhoneInput('CO', input, ['CO'])
    expect(lumenChangePhoneCountry(restricted, 'CO', ['CO', 'US'])).toMatchObject({
      country: { regionCode: 'CO' },
      nationalNumber: input,
      e164: null,
      isValid: false
    })
    expect(lumenChangePhoneCountry(restricted, 'US', ['CO'])).toMatchObject({
      country: { regionCode: 'CO' },
      nationalNumber: input,
      e164: null,
      isValid: false
    })
    expect(lumenChangePhoneCountry(restricted, 'US', ['CO', 'US'])).toMatchObject({
      country: { regionCode: 'US' },
      e164: '+13015551234',
      isValid: true
    })
    expect(lumenChangePhoneCountry(lumenResolvePhoneInput('CO', '60155'), 'US', ['CO', 'US'])).toMatchObject({
      country: { regionCode: 'US' },
      nationalNumber: '60155',
      e164: null,
      isValid: false
    })
    expect(restricted.nationalNumber).toBe(input)
  })

  it('bounds attacker-controlled text before metadata regex evaluation', () => {
    expect(lumenSanitizePhone(' +57 (601) 555-0123 ext. 9 ')).toBe('+5760155501239')
    const hostile = '+'.repeat(1_000_000)
    expect(lumenResolvePhoneInput('CO', hostile)).toMatchObject({ nationalNumber: hostile, e164: null, isValid: false })
    expect(lumenResolvePhoneInput('CO', '1'.repeat(19)).isValid).toBe(false)
  })
})
