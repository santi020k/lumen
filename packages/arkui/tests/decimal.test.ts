import { describe, expect, test as it } from 'vitest'

import {
  type LumenDecimalConfiguration,
  LumenDecimalKind,
  LumenDecimalSymbols,
  lumenDecimalInBounds,
  lumenDecimalSymbolsFromSamples,
  lumenParseDecimal,
  lumenStepDecimal
} from '../src/main/ets/components/Decimal'

const english = new LumenDecimalSymbols()
const spanish = lumenDecimalSymbolsFromSamples(english.digits, '1,1', '-1')
const arabic = lumenDecimalSymbolsFromSamples(['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'], '١٫١', '\u061c-١')

describe('localized decimal drafts', () => {
  it('keeps empty, unfinished, invalid, and complete drafts distinct', () => {
    expect(lumenParseDecimal('')).toEqual({ kind: LumenDecimalKind.Empty })
    for (const draft of ['-', '.', '1.', '-.']) expect(lumenParseDecimal(draft).kind).toBe(LumenDecimalKind.Incomplete)
    for (const draft of [' ', '1,000', '1e3', '1.2.3', '--1', '\u061c']) {
      expect(lumenParseDecimal(draft).kind).toBe(LumenDecimalKind.Invalid)
    }
    expect(lumenParseDecimal('0001.20')).toEqual({
      kind: LumenDecimalKind.Valid,
      value: { digits: '120', negative: false, scale: 2 }
    })
    expect(lumenParseDecimal('-0.00').value?.negative).toBe(false)
  })

  it('supports decimal separators, native digits, bidi marks, and localized minus signs', () => {
    expect(lumenParseDecimal('12,', spanish).kind).toBe(LumenDecimalKind.Incomplete)
    expect(lumenParseDecimal('12,5', spanish).value?.digits).toBe('125')
    expect(lumenParseDecimal('\u061c-١٢٫٥', arabic).value).toEqual({ digits: '125', negative: true, scale: 1 })
    const persian = lumenDecimalSymbolsFromSamples(english.digits, '1.1', '−1')
    expect(lumenParseDecimal('−12.5', persian).value?.negative).toBe(true)
  })

  it('bounds parsing work and rejects grouped or nonnumeric configuration', () => {
    expect(lumenParseDecimal('9'.repeat(129)).kind).toBe(LumenDecimalKind.Invalid)
    expect(lumenParseDecimal('9'.repeat(1_000_000)).kind).toBe(LumenDecimalKind.Invalid)
    for (const configuration of [
      { step: '0' },
      { step: '-1' },
      { min: '2', max: '1' },
      { max: '1,000' },
      { step: '1.' },
      { min: '١' },
      { max: '9'.repeat(129) }
    ]) {
      expect(() => lumenStepDecimal('1', true, english, configuration)).toThrow(RangeError)
    }
  })
})

describe('exact decimal stepping', () => {
  it.each([
    ['0.1', '0.2', '0.3', '-0.1'],
    ['999999999999999999999999.99', '0.01', '1000000000000000000000000', '999999999999999999999999.98'],
    ['-1.2', '0.3', '-0.9', '-1.5'],
    ['-0.1', '0.2', '0.1', '-0.3'],
    ['0.1', '0.2', '0.3', '-0.1'],
    ['1', '0.0001', '1.0001', '0.9999']
  ])('steps %s by %s without floating-point drift', (value, step, incremented, decremented) => {
    expect(lumenStepDecimal(value, true, english, { step })).toBe(incremented)
    expect(lumenStepDecimal(value, false, english, { step })).toBe(decremented)
  })

  it('matches an independent BigInt oracle across signs, scales and bounds', () => {
    const configurations: LumenDecimalConfiguration[] = [
      { step: '0.2' },
      { min: '-5', max: '5', step: '0.125' },
      { min: '10', max: '20', step: '3' },
      { max: '-2', step: '0.01' }
    ]
    const scale = 3
    const coefficient = (text: string): bigint => {
      const negative = text.startsWith('-')
      const unsigned = negative ? text.slice(1) : text
      const parts = unsigned.split('.')
      const integer = parts[0] ?? '0'
      const fraction = parts[1] ?? ''
      return BigInt(integer + fraction.padEnd(scale, '0')) * (negative ? -1n : 1n)
    }
    const format = (value: bigint): string => {
      const negative = value < 0n
      const digits = (negative ? -value : value).toString().padStart(scale + 1, '0')
      const integer = digits.slice(0, -scale)
      let fraction = digits.slice(-scale)
      while (fraction.endsWith('0')) fraction = fraction.slice(0, -1)
      return `${negative ? '-' : ''}${integer}${fraction ? `.${fraction}` : ''}`
    }
    for (const value of ['', '-10', '-4.5', '-0.001', '0', '0.1', '4.99', '10', '20', '999999999999999999.99']) {
      for (const configuration of configurations) {
        for (const increase of [false, true]) {
          const min = configuration.min === undefined ? undefined : coefficient(configuration.min)
          const max = configuration.max === undefined ? undefined : coefficient(configuration.max)
          const start = value === '' ? (min ?? (max !== undefined && max < 0n ? max : 0n)) : coefficient(value)
          let next = start + coefficient(configuration.step ?? '1') * (increase ? 1n : -1n)
          if (min !== undefined && next < min) next = min
          if (max !== undefined && next > max) next = max
          const expected = value !== '' && next === start ? undefined : format(next)
          expect(lumenStepDecimal(value, increase, english, configuration)).toBe(expected)
        }
      }
    }
  })

  it('preserves unfinished/invalid drafts and suppresses unavailable boundary steps', () => {
    for (const value of ['-', '12.', 'no']) expect(lumenStepDecimal(value, true, english, {})).toBeUndefined()
    expect(lumenStepDecimal('10', true, english, { max: '10' })).toBeUndefined()
    expect(lumenStepDecimal('1.00', false, english, { min: '1' })).toBeUndefined()
    expect(lumenStepDecimal('9'.repeat(128), true, english, {})).toBeUndefined()
    expect(lumenStepDecimal('', true, english, { min: '5', max: '10' })).toBe('6')
    expect(lumenStepDecimal('', false, english, { max: '-2' })).toBe('-3')
  })

  it('steps and bounds localized drafts while keeping configuration language-neutral', () => {
    expect(lumenStepDecimal('0,1', true, spanish, { step: '0.2' })).toBe('0,3')
    expect(lumenStepDecimal('١٫٥', false, arabic, { step: '0.25' })).toBe('١٫٢٥')
    expect(lumenDecimalInBounds('1,5', spanish, { min: '1.5', max: '2' })).toBe(true)
    expect(lumenDecimalInBounds('2,1', spanish, { min: '1.5', max: '2' })).toBe(false)
    expect(lumenDecimalInBounds('1,', spanish, { min: '1.5', max: '2' })).toBe(false)
  })
})
