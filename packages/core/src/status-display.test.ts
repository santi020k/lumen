import { describe, expect, test as it } from 'vitest'

import {
  formatLumenNumber,
  lumenFormattedNumberFallback,
  lumenMeterMaxSegments,
  parseLumenNumber,
  resolveLumenMeterRange,
  resolveLumenMeterSegments,
  resolveLumenMeterValueText,
  resolveLumenNumberFormatOptions,
  resolveLumenNumberLocale
} from './status-display.js'

describe('parseLumenNumber', () => {
  it('keeps finite numbers and plain decimal strings', () => {
    expect(parseLumenNumber(0)).toBe(0)
    expect(parseLumenNumber(-12.5)).toBe(-12.5)
    expect(parseLumenNumber('  -12.5 ')).toBe(-12.5)
    expect(parseLumenNumber('2e3')).toBe(2000)
  })

  it('rejects anything that is not a plain finite number', () => {
    for (const value of [
      undefined,
      null,
      '',
      ' ',
      'abc',
      '0x10',
      '1,234',
      'Infinity',
      Number.NaN,
      Number.POSITIVE_INFINITY,
      {},
      [],
      true,
      10n
    ]) {
      expect(parseLumenNumber(value)).toBeUndefined()
    }
  })

  it('rejects adversarially long input without scanning past the cap', () => {
    expect(parseLumenNumber('9'.repeat(100_000))).toBeUndefined()
    expect(parseLumenNumber(`1${'e'.repeat(100_000)}`)).toBeUndefined()
  })
})

describe('resolveLumenNumberLocale', () => {
  it('keeps supported locales and falls back to en otherwise', () => {
    expect(resolveLumenNumberLocale('de-DE')).toBe('de-DE')
    expect(resolveLumenNumberLocale(' es-CO ')).toBe('es-CO')

    for (const value of [undefined, '', 'not a locale!!', 42, 'x'.repeat(1000)]) {
      expect(resolveLumenNumberLocale(value)).toBe('en')
    }
  })
})

describe('resolveLumenNumberFormatOptions', () => {
  it('maps format to the Intl style and normalizes the currency code', () => {
    expect(resolveLumenNumberFormatOptions({ currency: 'usd', format: 'currency' })).toMatchObject({
      currency: 'USD',
      currencyDisplay: 'symbol',
      style: 'currency'
    })
  })

  it('falls back to decimal when currency or unit input is missing or malformed', () => {
    expect(resolveLumenNumberFormatOptions({ format: 'currency' }).style).toBe('decimal')
    expect(resolveLumenNumberFormatOptions({ currency: 'US$', format: 'currency' }).style).toBe('decimal')
    expect(resolveLumenNumberFormatOptions({ format: 'unit' }).style).toBe('decimal')
  })

  it('ignores unknown enum values and clamps fraction digits', () => {
    const options = resolveLumenNumberFormatOptions({
      format: 'money',
      maximumFractionDigits: 1,
      minimumFractionDigits: 99,
      notation: 'huge'
    })

    expect(options).toMatchObject({
      maximumFractionDigits: 20,
      minimumFractionDigits: 20,
      notation: 'standard',
      style: 'decimal'
    })
  })
})

describe('formatLumenNumber', () => {
  it('formats decimals across locales', () => {
    expect(formatLumenNumber(1234.5, { locale: 'en-US' }).text).toBe('1,234.5')
    expect(formatLumenNumber(1234.5, { locale: 'de-DE' }).text).toBe('1.234,5')
    expect(formatLumenNumber(1234.5, { locale: 'fr-FR' }).text).toBe(new Intl.NumberFormat('fr-FR').format(1234.5))
  })

  it('returns the machine-readable value separately from the visible text', () => {
    expect(formatLumenNumber(' -12.5 ', { locale: 'en-US' })).toEqual({ text: '-12.5', valid: true, value: '-12.5' })
    expect(formatLumenNumber(0.256, { format: 'percent', locale: 'en-US', maximumFractionDigits: 1 })).toEqual({
      text: '25.6%',
      valid: true,
      value: '0.256'
    })
  })

  it('names an ambiguous currency symbol for assistive technology', () => {
    expect(formatLumenNumber(1234.5, { currency: 'USD', format: 'currency', locale: 'en-US' })).toEqual({
      accessibleText: '1,234.50 US dollars',
      text: '$1,234.50',
      valid: true,
      value: '1234.5'
    })

    const pesos = formatLumenNumber(1234.5, { currency: 'COP', format: 'currency', locale: 'es-CO' })

    expect(pesos.text).toContain('$')
    expect(pesos.accessibleText).toBe(
      new Intl.NumberFormat('es-CO', { currency: 'COP', currencyDisplay: 'name', style: 'currency' }).format(1234.5)
    )
  })

  it('keeps distinctive currency symbols unless the name is always requested', () => {
    expect(
      formatLumenNumber(1234.5, { currency: 'EUR', format: 'currency', locale: 'en-US' }).accessibleText
    ).toBeUndefined()
    expect(
      formatLumenNumber(1234.5, { currency: 'EUR', currencyName: 'always', format: 'currency', locale: 'en-US' })
        .accessibleText
    ).toBe('1,234.50 euros')
    expect(
      formatLumenNumber(1234.5, { currency: 'USD', currencyName: 'never', format: 'currency', locale: 'en-US' })
        .accessibleText
    ).toBeUndefined()
    expect(
      formatLumenNumber(1234.5, { currency: 'USD', currencyDisplay: 'code', format: 'currency', locale: 'en-US' })
        .accessibleText
    ).toBeUndefined()
  })

  it('reads compact notation and units in their long form', () => {
    expect(formatLumenNumber(1_250_000, { locale: 'en-US', notation: 'compact' })).toMatchObject({
      accessibleText: '1.3 million',
      text: '1.3M'
    })
    expect(
      formatLumenNumber(1_250_000, { currency: 'USD', format: 'currency', locale: 'en-US', notation: 'compact' })
    ).toMatchObject({
      accessibleText: '1.3 million US dollars',
      text: '$1.3M'
    })
    expect(formatLumenNumber(12, { format: 'unit', locale: 'en-US', unit: 'kilobyte' })).toMatchObject({
      accessibleText: '12 kilobytes',
      text: '12 kB'
    })
  })

  it('applies sign display and fraction digits', () => {
    expect(formatLumenNumber(5, { locale: 'en-US', signDisplay: 'always' }).text).toBe('+5')
    expect(formatLumenNumber(5, { locale: 'en-US', maximumFractionDigits: 1, minimumFractionDigits: 3 }).text).toBe(
      '5.000'
    )
  })

  it('falls back to a plain decimal for options the runtime rejects', () => {
    expect(formatLumenNumber(12, { format: 'unit', locale: 'en-US', unit: 'banana' })).toEqual({
      text: '12',
      valid: true,
      value: '12'
    })
    expect(formatLumenNumber(5, { locale: 'not a locale!!' }).text).toBe('5')
  })

  it('renders the fallback for invalid input', () => {
    for (const value of ['abc', '0x10', '', Number.POSITIVE_INFINITY, undefined, null]) {
      expect(formatLumenNumber(value)).toEqual({ text: lumenFormattedNumberFallback, valid: false })
    }

    expect(formatLumenNumber('abc', {}, 'Unavailable')).toEqual({ text: 'Unavailable', valid: false })
  })
})

describe('resolveLumenMeterSegments', () => {
  it('keeps whole counts from 2 to the cap', () => {
    expect(resolveLumenMeterSegments(2)).toBe(2)
    expect(resolveLumenMeterSegments(5)).toBe(5)
    expect(resolveLumenMeterSegments('6')).toBe(6)
    expect(resolveLumenMeterSegments(lumenMeterMaxSegments)).toBe(24)
  })

  it('falls back to a continuous bar for anything else', () => {
    for (const value of [undefined, null, 0, 1, -3, 2.5, lumenMeterMaxSegments + 1, 1000, 'five', Number.NaN]) {
      expect(resolveLumenMeterSegments(value)).toBeUndefined()
    }
  })
})

describe('resolveLumenMeterRange', () => {
  it('defaults to 0-100 and clamps the value', () => {
    expect(resolveLumenMeterRange({ value: 64 })).toEqual({ max: 100, min: 0, value: 64 })
    expect(resolveLumenMeterRange({ max: 5, value: 9 })).toEqual({ max: 5, min: 0, value: 5 })
    expect(resolveLumenMeterRange({ max: 5, min: 2, value: -1 })).toEqual({ max: 5, min: 2, value: 2 })
  })

  it('never lets max fall below min', () => {
    expect(resolveLumenMeterRange({ max: 1, min: 4, value: 3 })).toEqual({ max: 4, min: 4, value: 4 })
  })
})

describe('resolveLumenMeterValueText', () => {
  it('reads a segmented meter as "value of max"', () => {
    expect(resolveLumenMeterValueText({ max: 5, segmented: true, value: 3 })).toBe('3 of 5')
    expect(resolveLumenMeterValueText({ max: 5000, locale: 'de-DE', segmented: true, value: 1234 })).toBe(
      '1.234 of 5.000'
    )
  })

  it('keeps the native reading for a continuous meter without a label', () => {
    expect(resolveLumenMeterValueText({ max: 5, value: 3 })).toBeUndefined()
  })

  it('uses a localized template and clamps out-of-range values', () => {
    expect(resolveLumenMeterValueText({ locale: 'es', max: 5, value: 3, valueLabel: '{value} of {max} seats' })).toBe(
      '3 of 5 seats'
    )
    expect(resolveLumenMeterValueText({ max: 5, segmented: true, value: 9 })).toBe('5 of 5')
    expect(resolveLumenMeterValueText({ max: 5, segmented: true, value: 3, valueLabel: '   ' })).toBe('3 of 5')
  })

  it('counts the segmented default from min so it matches the filled share', () => {
    expect(resolveLumenMeterValueText({ max: 20, min: 10, segmented: true, value: 15 })).toBe('5 of 10')
    expect(resolveLumenMeterValueText({ max: 5, min: 1, segmented: true, value: 1 })).toBe('0 of 4')
    expect(resolveLumenMeterValueText({ max: 20, min: 10, segmented: true, value: 3 })).toBe('0 of 10')
    // A custom label keeps the raw values for scales such as a 1 to 5 rating.
    expect(resolveLumenMeterValueText({ max: 5, min: 1, value: 3, valueLabel: '{value} of {max} stars' })).toBe(
      '3 of 5 stars'
    )
  })
})
