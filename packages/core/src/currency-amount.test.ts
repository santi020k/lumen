import { describe, expect, test as it } from 'vitest'

import { compareLumenAmountValues } from './amount-field.js'
import {
  formatLumenCurrencyDraft,
  fromLumenCurrencyMinorUnits,
  normalizeLumenCurrencyValue,
  parseLumenCurrencyDraft,
  resolveLumenCurrencyFormat,
  toLumenCurrencyMinorUnits
} from './currency-amount.js'

const usd = { currency: 'USD', locale: 'en-US', allowNegative: true }

describe('currency format resolution', () => {
  it('uses ISO minor units unless overridden', () => {
    expect(resolveLumenCurrencyFormat({ currency: 'usd' }).fractionDigits).toBe(2)
    expect(resolveLumenCurrencyFormat({ currency: 'JPY' }).fractionDigits).toBe(0)
    expect(resolveLumenCurrencyFormat({ currency: 'BHD' }).fractionDigits).toBe(3)
    expect(resolveLumenCurrencyFormat({ currency: 'USD', fractionDigits: 4 })).toMatchObject({
      fractionDigits: 4,
      minorUnits: 2
    })
  })

  it('rejects malformed codes and precision, and falls back for malformed locales', () => {
    expect(() => resolveLumenCurrencyFormat({ currency: 'US' })).toThrow(RangeError)
    expect(() => resolveLumenCurrencyFormat({ currency: 'USD', fractionDigits: 21 })).toThrow(RangeError)
    expect(resolveLumenCurrencyFormat({ currency: 'USD', locale: 'not a locale!' }).locale).toBe('en-US')
  })

  it('keeps parsing results stable while the bounded metadata cache evicts locales', () => {
    const euro = { currency: 'EUR', locale: 'de-DE', allowNegative: true }
    const before = parseLumenCurrencyDraft('-1.234,56 €', euro)

    // More locale and currency pairs than the cache holds, so the German entry is evicted and rebuilt.
    for (let index = 0; index < 80; index += 1) {
      parseLumenCurrencyDraft('1', { currency: index % 2 === 0 ? 'USD' : 'JPY', locale: `en-x-c${index}` })
    }

    expect(before).toBe('-1234.56')
    expect(parseLumenCurrencyDraft('-1.234,56 €', euro)).toBe(before)
    expect(parseLumenCurrencyDraft('1 234,56 €', { currency: 'EUR', locale: 'fr-FR' })).toBe('1234.56')
    expect(formatLumenCurrencyDraft('-1234.5', usd)).toBe('-$1,234.5')
  })
})

describe('currency drafts', () => {
  it('formats large drafts without floating-point rounding', () => {
    expect(formatLumenCurrencyDraft('9007199254740993123.45', usd)).toBe('$9,007,199,254,740,993,123.45')
    expect(formatLumenCurrencyDraft('-1234.5', usd)).toBe('-$1,234.5')
    expect(formatLumenCurrencyDraft('12.', usd)).toBe('$12.')
    expect(formatLumenCurrencyDraft('', usd)).toBe('')
  })

  it('rejects drafts beyond the currency precision', () => {
    expect(() => formatLumenCurrencyDraft('1.234', usd)).toThrow(RangeError)
    expect(() => formatLumenCurrencyDraft('1.5', { currency: 'JPY' })).toThrow(RangeError)
  })

  it.each([
    ['en-US', 'USD', '-1234567.50'],
    ['de-DE', 'EUR', '-1234567.50'],
    ['fr-FR', 'EUR', '-1234567.05'],
    ['ja-JP', 'JPY', '-1234567'],
    ['ar-EG', 'EGP', '-1234567.50'],
    ['hi-IN', 'INR', '-1234567.50']
  ])('round trips %s %s exactly', (locale, currency, draft) => {
    const options = { currency, locale, allowNegative: true }

    expect(parseLumenCurrencyDraft(formatLumenCurrencyDraft(draft, options), options)).toBe(draft)
  })

  it('accepts codes, symbols on either side and accounting parentheses', () => {
    expect(parseLumenCurrencyDraft('(1,234.50)', usd)).toBe('-1234.50')
    expect(parseLumenCurrencyDraft('USD 12.5', usd)).toBe('12.5')
    expect(parseLumenCurrencyDraft('12.50 $', usd)).toBe('12.50')
    expect(parseLumenCurrencyDraft('$-5', usd)).toBe('-5')
    expect(parseLumenCurrencyDraft('−$5', usd)).toBe('-5')
  })

  it('keeps empty and intermediate drafts distinct', () => {
    expect(parseLumenCurrencyDraft('', usd)).toBe('')
    expect(parseLumenCurrencyDraft('$', usd)).toBe('')
    expect(parseLumenCurrencyDraft('-', usd)).toBe('-')
    expect(parseLumenCurrencyDraft('$.5', usd)).toBe('0.5')
  })

  it('rejects ambiguous or lossy text', () => {
    expect(parseLumenCurrencyDraft('$1,23.45', usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft('$12.345', usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft('-$5', { currency: 'USD' })).toBeUndefined()
    expect(parseLumenCurrencyDraft('-(5)', usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft('$$5', usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft('--5', usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft('5 apples', usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft('1e3', usd)).toBeUndefined()
  })

  it('treats typed spaces as no-break group separators', () => {
    const options = { currency: 'EUR', locale: 'fr-FR' }

    expect(parseLumenCurrencyDraft('1 234,5 €', options)).toBe('1234.5')
  })

  it('allows loose grouping while editing', () => {
    expect(parseLumenCurrencyDraft('$1,23', usd, false)).toBe('123')
  })

  it('bounds adversarial input', () => {
    expect(parseLumenCurrencyDraft('9'.repeat(100000), usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft(`${'$'.repeat(500)}1`, usd)).toBeUndefined()
    expect(parseLumenCurrencyDraft(`${' '.repeat(1000)}1`, usd)).toBe('1')
  })
})

describe('currency values and minor units', () => {
  it('normalizes complete values for storage without rounding', () => {
    expect(normalizeLumenCurrencyValue('12.5', usd)).toBe('12.50')
    expect(normalizeLumenCurrencyValue('007.5', usd)).toBe('7.50')
    expect(normalizeLumenCurrencyValue('12.', usd)).toBe('12.00')
    expect(normalizeLumenCurrencyValue('-0.00', usd)).toBe('0.00')
    expect(normalizeLumenCurrencyValue('1200', { currency: 'JPY' })).toBe('1200')
    expect(normalizeLumenCurrencyValue('1.234', usd)).toBeUndefined()
    expect(normalizeLumenCurrencyValue('-1', { currency: 'USD' })).toBeUndefined()
    expect(normalizeLumenCurrencyValue('-', usd)).toBeUndefined()
  })

  it('converts to and from bigint minor units exactly', () => {
    expect(toLumenCurrencyMinorUnits('9007199254740993.07', usd)).toBe(900719925474099307n)
    expect(toLumenCurrencyMinorUnits('-0.5', usd)).toBe(-50n)
    expect(toLumenCurrencyMinorUnits('-0.5', { currency: 'USD' })).toBeUndefined()
    expect(toLumenCurrencyMinorUnits('0.001', usd)).toBeUndefined()
    expect(fromLumenCurrencyMinorUnits(900719925474099307n, usd)).toBe('9007199254740993.07')
    expect(fromLumenCurrencyMinorUnits(-5n, usd)).toBe('-0.05')
    expect(fromLumenCurrencyMinorUnits(1200n, { currency: 'JPY' })).toBe('1200')
    expect(fromLumenCurrencyMinorUnits(1n, { currency: 'BHD' })).toBe('0.001')
  })
})

describe('exact amount comparison', () => {
  it('orders complete decimals beyond float precision', () => {
    expect(compareLumenAmountValues('9007199254740993.01', '9007199254740993')).toBe(1)
    expect(compareLumenAmountValues('-1.50', '-1.5')).toBe(0)
    expect(compareLumenAmountValues('-2', '1')).toBe(-1)
    expect(compareLumenAmountValues('1.', '1')).toBeUndefined()
  })
})
