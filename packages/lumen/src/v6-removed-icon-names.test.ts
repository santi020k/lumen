import { resolveLumenIconName } from '@santi020k/lumen-core/icons'
import { describe, expect, test as it } from 'vitest'

import { lumen6RemovedIconNames, lumen6RemovedNativeIconNames } from './v6-removed-icon-names.js'

describe('Lumen 6 removed icon name tables', () => {
  it('map every removed web alias to a different canonical name that still resolves', () => {
    const entries = Object.entries(lumen6RemovedIconNames)

    expect(entries.length).toBeGreaterThan(200)
    expect(lumen6RemovedIconNames['trash-2']).toBe('trash')
    expect(lumen6RemovedIconNames['alert-circle']).toBe('circle-exclamation-point')

    for (const [removed, replacement] of entries) {
      expect(replacement).not.toBe(removed)
      expect(Object.hasOwn(lumen6RemovedIconNames, replacement)).toBe(false)
      expect(resolveLumenIconName(replacement)).toBe(replacement)
    }
  })

  it('keeps native pack prefixes and never chains removed native names', () => {
    expect(lumen6RemovedNativeIconNames['brand:x']).toBe('brand:x-twitter')
    expect(lumen6RemovedNativeIconNames['trash-2']).toBe('trash')

    for (const [removed, replacement] of Object.entries(lumen6RemovedNativeIconNames)) {
      expect(replacement).not.toBe(removed)
      expect(Object.hasOwn(lumen6RemovedNativeIconNames, replacement)).toBe(false)
      expect(removed.includes(':')).toBe(replacement.includes(':'))
    }
  })

  it('tables are frozen', () => {
    expect(Object.isFrozen(lumen6RemovedIconNames)).toBe(true)
    expect(Object.isFrozen(lumen6RemovedNativeIconNames)).toBe(true)
  })
})
