import { describe, expect, test as it } from 'vitest'

import { hasUnsafeUrlCharacter } from './url-safety.js'

describe('hasUnsafeUrlCharacter', () => {
  it('accepts printable URL characters', () => {
    expect(hasUnsafeUrlCharacter('')).toBe(false)
    expect(hasUnsafeUrlCharacter('https://example.com/a?b=c#d')).toBe(false)
    expect(hasUnsafeUrlCharacter('/docs/é~!')).toBe(false)
    expect(hasUnsafeUrlCharacter(String.fromCharCode(33, 126, 128))).toBe(false)
  })

  it('rejects controls, space, DEL, and backslash anywhere in the value', () => {
    for (const code of [0, 9, 10, 13, 31, 32, 127, 92]) {
      expect(hasUnsafeUrlCharacter(`https://example.com/${String.fromCharCode(code)}x`)).toBe(true)
    }
  })

  it('scans adversarial-length input linearly', () => {
    const long = 'a'.repeat(200_000)

    expect(hasUnsafeUrlCharacter(long)).toBe(false)
    expect(hasUnsafeUrlCharacter(`${long}\\`)).toBe(true)
  })
})
