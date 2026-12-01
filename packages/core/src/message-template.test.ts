import { describe, expect, test } from 'vitest'

import { formatLumenMessageTemplate, resolveLumenMessageOverrides } from './message-template.js'

describe('formatLumenMessageTemplate', () => {
  test('replaces every placeholder, including repeats', () => {
    expect(formatLumenMessageTemplate('Moved {item} to {position} of {count}; {item} again', { count: 5, item: 'Photo 3', position: 2 }))
      .toBe('Moved Photo 3 to 2 of 5; Photo 3 again')
  })

  test('leaves unknown, empty, and unclosed placeholders as written', () => {
    expect(formatLumenMessageTemplate('{missing} {} {item', { item: 'x' })).toBe('{missing} {} {item')
    expect(formatLumenMessageTemplate('{{item}}', { item: 'x' })).toBe('{x}')
  })

  test('never scans inserted values again', () => {
    expect(formatLumenMessageTemplate('{a}', { a: '{b}', b: 'nope' })).toBe('{b}')
  })

  test('ignores inherited keys', () => {
    expect(formatLumenMessageTemplate('{toString}', {})).toBe('{toString}')
  })

  test('formats adversarial-length input in linear time', () => {
    const template = '{'.repeat(100_000) + 'item'

    expect(formatLumenMessageTemplate(template, { item: 'x' })).toBe(template)
    expect(formatLumenMessageTemplate('{item}'.repeat(50_000), { item: 'x' })).toBe('x'.repeat(50_000))
  })
})

describe('resolveLumenMessageOverrides', () => {
  test('keeps only nonempty string overrides for known keys', () => {
    expect(resolveLumenMessageOverrides({ a: 'A', b: 'B' }, { a: 'Custom', b: '  ', c: 'extra' })).toEqual({ a: 'Custom', b: 'B' })
    expect(resolveLumenMessageOverrides({ a: 'A' }, { a: 3 })).toEqual({ a: 'A' })
    expect(resolveLumenMessageOverrides({ a: 'A' }, null)).toEqual({ a: 'A' })
  })
})
