import { describe, expect, test as it } from 'vitest'

import { resolveLumenTableNumeric } from './table.js'

describe('numeric table presentation', () => {
  it('can be chosen independently of the sorting contract', () => {
    expect(resolveLumenTableNumeric(true)).toBe(true)
    expect(resolveLumenTableNumeric(true, 'string')).toBe(true)
    expect(resolveLumenTableNumeric(false, 'number')).toBe(false)
  })

  it('retains the numeric-sort default and ignores invalid runtime flags', () => {
    expect(resolveLumenTableNumeric(undefined, 'number')).toBe(true)
    expect(resolveLumenTableNumeric(undefined, 'string')).toBe(false)
    expect(resolveLumenTableNumeric('true')).toBe(false)
    expect(resolveLumenTableNumeric({}, 'number')).toBe(true)
  })
})
