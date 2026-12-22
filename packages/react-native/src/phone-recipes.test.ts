import { getLumenPhoneCountry, type LumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'
import { describe, expect, test as it } from 'vitest'

import {
  createLumenPhoneResolver,
  isLumenPhoneValueAwaitingEngine,
  resolveLumenPhoneControlledValue,
  resolveLumenPhoneInputValue
} from './phone-recipes.js'

const engine = { resolveLumenPhoneNumber }

const country = (regionCode: string): LumenPhoneCountry => {
  const match = getLumenPhoneCountry(regionCode)

  if (!match) throw new Error(`Missing ${regionCode}`)

  return match
}

describe('Lumen React Native phone recipes', () => {
  it('keeps pasted international numbers within the allowed country list', () => {
    const unitedStates = country('US')

    const value = resolveLumenPhoneInputValue(
      resolveLumenPhoneNumber,
      [unitedStates],
      unitedStates,
      '+442071838750',
      {}
    )

    expect(value.country.regionCode).toBe('US')
  })

  it('constrains externally controlled values before display', () => {
    const colombia = country('CO')
    const unitedStates = country('US')
    const resolver = createLumenPhoneResolver(engine, [colombia], {})

    const externalValue = resolveLumenPhoneInputValue(
      resolveLumenPhoneNumber,
      [unitedStates],
      unitedStates,
      '2125550123',
      {}
    )
    const constrainedValue = resolveLumenPhoneControlledValue(resolver, [colombia], externalValue)

    expect(constrainedValue.country.regionCode).toBe('CO')
    expect(constrainedValue.nationalNumber).toContain('212')
  })

  it('keeps typing as typed and reports no validity until the engine loads', () => {
    const unitedStates = country('US')
    const waiting = createLumenPhoneResolver(null, [unitedStates], {})
    const typed = waiting.resolveOffered(unitedStates, ' (212) 555-0123 ')

    expect(waiting.canValidate).toBe(false)
    expect(typed).toEqual({ country: unitedStates, e164: null, isValid: false, nationalNumber: '2125550123' })
    expect(isLumenPhoneValueAwaitingEngine(waiting, typed)).toBe(false)
    // Without the engine a controlled value shows as it is.
    expect(resolveLumenPhoneControlledValue(waiting, [unitedStates], typed)).toBe(typed)
  })

  it('formats and validates a number typed before the engine loaded once it has', () => {
    const unitedStates = country('US')
    const typed = createLumenPhoneResolver(null, [unitedStates], {}).resolveOffered(unitedStates, '2015550123')
    const loaded = createLumenPhoneResolver(engine, [unitedStates], {})
    const resolved = resolveLumenPhoneControlledValue(loaded, [unitedStates], typed)

    expect(isLumenPhoneValueAwaitingEngine(loaded, typed)).toBe(true)
    expect(resolved).toEqual(resolveLumenPhoneNumber(unitedStates, '2015550123', {}))
    expect(resolved.isValid).toBe(true)
    // A resolved value isn't resolved again.
    expect(isLumenPhoneValueAwaitingEngine(loaded, resolved)).toBe(false)
    expect(resolveLumenPhoneControlledValue(loaded, [unitedStates], resolved)).toBe(resolved)
  })

  it('validates an early edit in the current country when the picker has no choices', () => {
    const unitedStates = country('US')
    const typed = createLumenPhoneResolver(null, [], {}).resolveOffered(unitedStates, '2015550123')
    const resolved = resolveLumenPhoneControlledValue(createLumenPhoneResolver(engine, [], {}), [], typed)

    expect(resolved).toEqual(resolveLumenPhoneNumber(unitedStates, '2015550123'))
    expect(resolved.e164).toBe('+12015550123')
    expect(resolved.isValid).toBe(true)
  })
})
