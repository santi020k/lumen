import { describe, expect, test as it } from 'vitest'

import { normalizeLumenElementId, resolveLumenSettingsRowIds } from './settings-row.js'

describe('normalizeLumenElementId', () => {
  it('trims valid ids', () => {
    expect(normalizeLumenElementId('  sync  ')).toBe('sync')
  })

  it.each([undefined, null, 4, '', '   ', 'two words', 'tab\tid', 'x'.repeat(257)])('rejects %j', value => {
    expect(normalizeLumenElementId(value)).toBeUndefined()
  })

  it('scans adversarial input in linear time', () => {
    const started = performance.now()

    expect(normalizeLumenElementId(`${'a'.repeat(255)} `)).toBe('a'.repeat(255))
    expect(normalizeLumenElementId(' '.repeat(100_000))).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(100)
  })
})

describe('resolveLumenSettingsRowIds', () => {
  it('derives label and description ids from the control id', () => {
    expect(resolveLumenSettingsRowIds('sync', 'row-1')).toEqual({
      controlId: 'sync',
      descriptionId: 'sync-description',
      labelId: 'sync-label'
    })
  })

  it('falls back to the prefix without a control id', () => {
    expect(resolveLumenSettingsRowIds(undefined, 'row-1')).toEqual({
      controlId: undefined,
      descriptionId: 'row-1-description',
      labelId: 'row-1-label'
    })
  })

  it('ignores an invalid control id and an invalid prefix', () => {
    expect(resolveLumenSettingsRowIds('has space', 'bad prefix')).toEqual({
      controlId: undefined,
      descriptionId: 'ui-settings-row-description',
      labelId: 'ui-settings-row-label'
    })
  })
})
