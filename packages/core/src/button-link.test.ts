import { describe, expect, it } from 'vitest'

import { lumenButtonLinkVariants, normalizeLumenButtonLinkVariant } from './button-link.js'

describe('normalizeLumenButtonLinkVariant', () => {
  it('keeps every supported variant', () => {
    for (const variant of lumenButtonLinkVariants) expect(normalizeLumenButtonLinkVariant(variant)).toBe(variant)
  })

  it('falls back to primary for Button-only, unknown, and non-string values', () => {
    for (const value of ['destructive', 'link', 'default', 'Outline', '', ' primary', undefined, null, 1, {}])
      expect(normalizeLumenButtonLinkVariant(value)).toBe('primary')
  })
})
