import { describe, expect, test } from 'vitest'

import { normalizeLumenElementId, resolveLumenSettingsRowIds } from './settings-row.js'

describe('normalizeLumenElementId', () => {
  test('trims valid ids', () => {
    expect(normalizeLumenElementId('  sync  ')).toBe('sync')
  })

  test.each([undefined, null, 4, '', '   ', 'two words', 'tab\tid', 'x'.repeat(257)])('rejects %j', value => {
    expect(normalizeLumenElementId(value)).toBeUndefined()
  })

  test('scans adversarial input in linear time', () => {
    const started = performance.now()

    expect(normalizeLumenElementId(`${'a'.repeat(255)} `)).toBe('a'.repeat(255))
    expect(normalizeLumenElementId(' '.repeat(100_000))).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(100)
  })
})

describe('resolveLumenSettingsRowIds', () => {
  test('derives label and description ids from the control id', () => {
    expect(resolveLumenSettingsRowIds('sync', 'row-1')).toEqual({
      controlId: 'sync',
      descriptionId: 'sync-description',
      labelId: 'sync-label'
    })
  })

  test('falls back to the prefix without a control id', () => {
    expect(resolveLumenSettingsRowIds(undefined, 'row-1')).toEqual({
      controlId: undefined,
      descriptionId: 'row-1-description',
      labelId: 'row-1-label'
    })
  })

  test('ignores an invalid control id and an invalid prefix', () => {
    expect(resolveLumenSettingsRowIds('has space', 'bad prefix')).toEqual({
      controlId: undefined,
      descriptionId: 'ui-settings-row-description',
      labelId: 'ui-settings-row-label'
    })
  })
})
