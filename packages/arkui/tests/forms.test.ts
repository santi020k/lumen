import { describe, expect, test as it } from 'vitest'

import {
  type LumenFormOption,
  lumenFormEditable,
  lumenFormLabel,
  lumenFormMessage,
  lumenFormOptions,
  lumenFormSelection,
  lumenMultiSelection,
  lumenNormalizeOTP,
  lumenOTPInsert,
  lumenOTPLength,
  lumenRangeProposal,
  lumenRangeValue,
  lumenRatingOptions,
  lumenRatingState,
  lumenSliderState
} from '../src/main/ets/components/FormControls'

const options: LumenFormOption[] = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two', disabled: true },
  { value: 'three', label: 'Three', description: 'Available' }
]

describe('form field context', () => {
  it('exposes required copy and gives errors precedence over supporting text', () => {
    expect(lumenFormLabel('Email', true, 'Obligatorio')).toBe('Email (Obligatorio)')
    expect(lumenFormLabel('Email', false, 'Required')).toBe('Email')
    expect(lumenFormMessage('Used for receipts', '')).toBe('Used for receipts')
    expect(lumenFormMessage('Used for receipts', 'Enter an address')).toBe('Enter an address')
  })

  it('keeps read-only and disabled fields unavailable to editing and step actions', () => {
    expect(lumenFormEditable(false, false)).toBe(true)
    expect(lumenFormEditable(false, true)).toBe(false)
    expect(lumenFormEditable(true, false)).toBe(false)
    expect(lumenFormEditable(true, true)).toBe(false)
  })
})

describe('controlled form selections', () => {
  it('retains caller order and refuses duplicate or unlabeled options', () => {
    expect(lumenFormOptions(options)).toBe(options)
    expect(() =>
      lumenFormOptions([
        { value: 'x', label: 'X' },
        { value: 'x', label: 'Duplicate' }
      ])
    ).toThrow(RangeError)
    expect(() => lumenFormOptions([{ value: ' ', label: 'X' }])).toThrow(RangeError)
    expect(() => lumenFormOptions([{ value: 'x', label: '  ' }])).toThrow(RangeError)
    expect(lumenFormOptions([])).toEqual([])
  })

  it('only accepts changed, available values in the current option page', () => {
    expect(lumenFormSelection('one', 'three', options, false, false)).toBe(true)
    expect(lumenFormSelection('one', 'one', options, false, false)).toBe(false)
    expect(lumenFormSelection('one', 'two', options, false, false)).toBe(false)
    expect(lumenFormSelection('one', 'missing', options, false, false)).toBe(false)
    expect(lumenFormSelection('one', 'three', options, true, false)).toBe(false)
    expect(lumenFormSelection('one', 'three', options, false, true)).toBe(false)
  })

  it('preserves off-page selections, de-duplicates values, and never mutates state', () => {
    const current = ['off-page', 'one', 'one']

    expect(lumenMultiSelection(current, 'three', true)).toEqual(['off-page', 'one', 'three'])
    expect(lumenMultiSelection(current, 'one', false)).toEqual(['off-page'])
    expect(lumenMultiSelection(current, 'one', true)).toEqual(['off-page', 'one'])
    expect(current).toEqual(['off-page', 'one', 'one'])
  })
})

describe('native slider bounds', () => {
  it('snaps to a minimum-relative step and includes the exact maximum', () => {
    expect(lumenSliderState(48, 0, 100, 10)).toEqual({ min: 0, max: 100, step: 10, value: 50 })
    expect(lumenSliderState(8, 3, 13, 2).value).toBe(9)
    expect(lumenSliderState(100, 0, 100, 30).value).toBe(100)
    expect(lumenSliderState(-99, 0, 100, 0).value).toBe(0)
    expect(lumenSliderState(Number.NaN, 20, 40, 0).value).toBe(20)
    expect(lumenSliderState(5, 0, 10, 100).step).toBe(10)
  })

  it('rejects unusable configuration before it reaches native controls', () => {
    for (const [min, max, step] of [
      [1, 1, 1],
      [2, 1, 1],
      [0, Number.POSITIVE_INFINITY, 1],
      [-Number.MAX_VALUE, Number.MAX_VALUE, 1],
      [0, 100, -1],
      [0, 100, Number.MIN_VALUE],
      [0, Number.MIN_VALUE, 0],
      [0, 100, Number.NaN]
    ]) {
      expect(() => lumenSliderState(0, min ?? 0, max ?? 0, step ?? 0)).toThrow(RangeError)
    }
  })

  it('normalizes crossed endpoints and keeps each adjustment within the other endpoint', () => {
    expect(lumenRangeValue(90, 10, 0, 100, 5)).toEqual({ lower: 10, upper: 90 })
    expect(lumenRangeValue(Number.NaN, Number.NaN, 0, 100, 0)).toEqual({ lower: 0, upper: 100 })
    const value = { lower: 20, upper: 80 }

    expect(lumenRangeProposal(value, 95, true, 0, 100, 5)).toEqual({ lower: 80, upper: 80 })
    expect(lumenRangeProposal(value, 5, false, 0, 100, 5)).toEqual({ lower: 20, upper: 20 })
    expect(lumenRangeProposal(value, 44, true, 0, 100, 5)).toEqual({ lower: 45, upper: 80 })
    expect(value).toEqual({ lower: 20, upper: 80 })
  })
})

describe('whole-star ratings', () => {
  it('includes unrated zero and bounds work for malformed or extreme input', () => {
    expect(lumenRatingOptions(5)).toEqual([0, 1, 2, 3, 4, 5])
    expect(lumenRatingState(3.8, 5)).toEqual({ max: 5, value: 3 })
    expect(lumenRatingState(99, 5)).toEqual({ max: 5, value: 5 })
    expect(lumenRatingState(Number.NaN, Number.NaN)).toEqual({ max: 5, value: 0 })
    expect(lumenRatingOptions(1_000_000)).toHaveLength(101)
    expect(lumenRatingOptions(-1)).toEqual([0, 1])
  })
})

describe('one-time codes', () => {
  it('normalizes localized digits and common paste separators atomically', () => {
    expect(lumenNormalizeOTP('１２٣ ٤-५６', 6)).toBe('123456')
    expect(lumenNormalizeOTP('12\n34 56', 6)).toBe('123456')
    expect(lumenNormalizeOTP('', 6)).toBe('')
    expect(lumenNormalizeOTP('12code34', 6)).toBeUndefined()
    expect(lumenNormalizeOTP('1234567', 6)).toBeUndefined()
    expect(lumenNormalizeOTP('1'.repeat(1_000_000), 6)).toBeUndefined()
  })

  it('retains native selection replacement semantics for normalized paste', () => {
    expect(lumenOTPInsert('123456', '٩٨', 2, 4, 6)).toBe('129856')
    expect(lumenOTPInsert('12', '３-４', 2, 2, 6)).toBe('1234')
    expect(lumenOTPInsert('123456', '7', 6, 6, 6)).toBeUndefined()
    expect(lumenOTPInsert('12', '3', -1, 0, 6)).toBeUndefined()
    expect(lumenOTPInsert('12', '3', 2, 1, 6)).toBeUndefined()
    expect(lumenOTPInsert('12', '3', 0, 3, 6)).toBeUndefined()
  })

  it('rejects lengths outside the supported 1..12 range', () => {
    expect(lumenOTPLength(1)).toBe(1)
    expect(lumenOTPLength(12)).toBe(12)
    for (const length of [0, 13, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => lumenNormalizeOTP('', length)).toThrow(RangeError)
    }
  })
})
