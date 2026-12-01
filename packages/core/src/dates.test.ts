// cspell:words Elegir fecha enero Choisir précédent próximo Escolher Mois
// cspell:words اختيار تاريخ
import { describe, expect, test as it } from 'vitest'

import {
  isLumenDateBoundsValid,
  isLumenDateRangeValid,
  lumenDateLocales,
  parseLumenDate,
  resolveLumenDateLabels,
  resolveLumenDateLocale
} from './dates.js'

describe('Gregorian date contracts', () => {
  it.each([null, undefined, 20260101, [], {}, { start: '2026-01-01' }, { start: 1, end: '2026-01-02' }])(
    'rejects malformed range records (%#)',
    range => {
      expect(isLumenDateRangeValid(range)).toBe(false)
    }
  )
  it.each([null, undefined, 20260101, ['2026-01-01'], {}])('rejects non-string input (%#)', value => {
    expect(parseLumenDate(value)).toBeNull()
  })

  it.each(['0001-01-01', '0099-12-31', '2000-02-29', '2024-02-29', '9999-12-31'])('accepts %s exactly', value => {
    expect(parseLumenDate(value)?.toISOString().slice(0, 10)).toBe(value)
  })

  it.each([
    '',
    '0000-01-01',
    '2026-2-01',
    '2026-02-29',
    '1900-02-29',
    '2026-04-31',
    '2026-00-10',
    '2026-13-01',
    '2026-01-00',
    '+010000-01-01',
    '2026-01-01T12:00Z',
    '1'.repeat(100_000)
  ])('rejects invalid dates without normalization (%#)', value => {
    expect(parseLumenDate(value)).toBeNull()
  })

  it('checks complete ordered ranges and inclusive real bounds', () => {
    const range = { start: '2026-01-01', end: '2026-01-31' }

    expect(isLumenDateRangeValid(range, range.start, range.end)).toBe(true)
    expect(isLumenDateRangeValid({ start: range.end, end: range.start })).toBe(false)
    expect(isLumenDateRangeValid(range, '2026-01-02')).toBe(false)
    expect(isLumenDateRangeValid(range, undefined, '2026-01-30')).toBe(false)
    expect(isLumenDateBoundsValid('2026-02-30')).toBe(false)
    expect(isLumenDateBoundsValid('2026-02-01', '2026-01-01')).toBe(false)
    expect(isLumenDateBoundsValid()).toBe(true)
    expect(isLumenDateBoundsValid('')).toBe(false)
  })

  it('normalizes locale tags safely and supplies language defaults', () => {
    expect(resolveLumenDateLocale('es-co')).toBe('es-CO')
    expect(resolveLumenDateLocale('not_a_locale')).toBe('en')
    expect(resolveLumenDateLabels('es-CO').previousMonth).toBe('Mes anterior')
    expect(resolveLumenDateLabels('es').chooseDate).toBe('Elegir fecha')
    expect(resolveLumenDateLabels('fr-CA').chooseDate).toBe('Choisir une date')
    expect(resolveLumenDateLabels('pt-BR').chooseDate).toBe('Escolher data')
    expect(resolveLumenDateLabels('ar-EG').chooseDate).toBe('اختيار تاريخ')
    expect(resolveLumenDateLabels('de').chooseDate).toBe('Choose date')
    expect(resolveLumenDateLabels('not_a_locale').chooseDate).toBe('Choose date')
  })

  it.each(lumenDateLocales)('%s supplies all date labels without exposing shared mutable state', locale => {
    const labels = resolveLumenDateLabels(locale)
    const values = [labels.previousMonth, labels.nextMonth, labels.chooseDate, labels.invalidRange]
    expect(values.every(label => label.trim().length > 0)).toBe(true)
    labels.chooseDate = 'Changed'
    expect(resolveLumenDateLabels(locale).chooseDate).not.toBe('Changed')
  })

  it('preserves explicit product copy and ignores empty label overrides', () => {
    expect(resolveLumenDateLabels('fr', { chooseDate: 'Arrival date', previousMonth: '  ' })).toMatchObject({
      chooseDate: 'Arrival date',
      previousMonth: 'Mois précédent'
    })
  })
})
