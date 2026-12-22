import { getLumenPhoneCountries, getLumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'
import { describe, expect, test as it } from 'vitest'

import {
  createReactPhoneResolver,
  isUnresolvedReactPhoneNumber,
  resolveReactPhoneInputCountry,
  resolveReactPhoneInputValue
} from './phone-recipes.js'

describe('React phone input recipes', () => {
  it('keeps implicit defaults inside restricted country options', () => {
    const countries = getLumenPhoneCountries({ locale: 'en' })
    const colombia = countries.find(country => country.regionCode === 'CO')

    if (!colombia) throw new Error('Expected Colombia phone metadata')

    expect(resolveReactPhoneInputCountry([colombia], 'US', 'en', undefined)).toBe(colombia)

    const unitedStates = countries.find(country => country.regionCode === 'US')

    if (!unitedStates) throw new Error('Expected United States phone metadata')

    const controlledValue = resolveLumenPhoneNumber(unitedStates, '4155552671', { locale: 'en' })

    expect(resolveReactPhoneInputCountry([colombia], 'US', 'en', controlledValue)).toBe(colombia)
  })

  it('prefers exact regions over shared calling codes', () => {
    const countries = getLumenPhoneCountries({ locale: 'en' })
    const canada = countries.find(country => country.regionCode === 'CA')
    const unitedStates = countries.find(country => country.regionCode === 'US')

    if (!canada || !unitedStates) throw new Error('Expected North American phone metadata')

    const canadianValue = resolveLumenPhoneNumber(canada, '6045550123', { locale: 'en' })

    expect(resolveReactPhoneInputCountry([unitedStates, canada], 'US', 'en', canadianValue)).toBe(canada)
    expect(resolveReactPhoneInputCountry([unitedStates, canada], 'CA', 'en', undefined)).toBe(canada)
  })

  it('keeps pasted international numbers inside restricted country options', () => {
    const countries = getLumenPhoneCountries({ locale: 'en' })
    const colombia = countries.find(country => country.regionCode === 'CO')

    if (!colombia) throw new Error('Expected Colombia phone metadata')

    const value = resolveReactPhoneInputValue(resolveLumenPhoneNumber, [colombia], colombia, '+1 212 555 0123', {
      locale: 'en'
    })

    expect(value.country).toBe(colombia)
    expect(value.nationalNumber).toContain('212')

    const incompleteValue = resolveReactPhoneInputValue(resolveLumenPhoneNumber, [colombia], colombia, '+33 1', {
      locale: 'en'
    })

    expect(incompleteValue.country).toBe(colombia)
    expect(incompleteValue.nationalNumber).not.toContain('+')

    const france = countries.find(country => country.regionCode === 'FR')

    if (!france) throw new Error('Expected France phone metadata')

    const controlledValue = resolveLumenPhoneNumber(france, '+33 1', { locale: 'en' })
    const remappedControlledValue = resolveReactPhoneInputValue(
      resolveLumenPhoneNumber,
      [colombia],
      colombia,
      controlledValue.nationalNumber,
      {
        locale: 'en'
      }
    )

    expect(remappedControlledValue.country).toBe(colombia)
    expect(remappedControlledValue.nationalNumber).not.toContain('+')
  })

  it('keeps input as typed until the phone engine loads, then resolves it', () => {
    const colombia = getLumenPhoneCountry('CO', { locale: 'en' })

    if (!colombia) throw new Error('Expected Colombia phone metadata')

    const pending = createReactPhoneResolver(null, [colombia], { locale: 'en' })
    const typed = pending.resolveOffered(colombia, ' 601 555-0123 ')

    expect(pending.canValidate).toBe(false)
    expect(typed).toEqual({ country: colombia, e164: null, isValid: false, nationalNumber: '6015550123' })
    expect(isUnresolvedReactPhoneNumber(typed)).toBe(true)
    expect(pending.resolve(colombia, '+57 601').nationalNumber).toBe('+57601')

    const loaded = createReactPhoneResolver({ resolveLumenPhoneNumber }, [colombia], { locale: 'en' })
    const resolved = loaded.resolveOffered(colombia, typed.nationalNumber)

    expect(loaded.canValidate).toBe(true)
    expect(resolved.e164).toBe('+576015550123')
    expect(resolved.isValid).toBe(true)
    expect(isUnresolvedReactPhoneNumber(resolved)).toBe(false)
    expect(loaded.resolveOffered(colombia, '+1 212 555 0123').country).toBe(colombia)
    expect(loaded.resolve(colombia, '+1 212 555 0123').country.regionCode).toBe('US')
  })
})
