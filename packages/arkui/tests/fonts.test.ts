import { describe, expect, test as it } from 'vitest'

import { LumenFontFamily, lumenFontDefinition } from '../src/main/ets/fonts/FontCatalog.generated'
import { lumenRegisteredFontFamily } from '../src/main/ets/fonts/Fonts'

describe('bundled font catalog', () => {
  it('provides the complete canonical family selection with variable weight ranges', () => {
    expect(Object.values(LumenFontFamily)).toEqual([
      '',
      'Lumen Manrope',
      'Lumen Inter',
      'Lumen Bricolage Grotesque',
      'Lumen Montserrat',
      'Lumen Geist',
      'Lumen JetBrains Mono'
    ])

    for (const family of Object.values(LumenFontFamily).filter(value => value !== LumenFontFamily.System)) {
      const definition = lumenFontDefinition(family)

      expect(definition?.family).toBe(family)
      expect(definition?.fileName).toMatch(/^[A-Za-z]+\.ttf$/)
      expect(definition?.minWeight).toBeLessThanOrEqual(400)
      expect(definition?.maxWeight).toBeGreaterThanOrEqual(700)
    }
  })

  it('keeps system and host-registered families outside the bundled catalog', () => {
    expect(lumenFontDefinition(LumenFontFamily.System)).toBeUndefined()
    expect(lumenFontDefinition('Company Sans')).toBeUndefined()
  })
})

describe('font registration', () => {
  it('registers the bundled family before returning its native name', () => {
    const registered: string[] = []
    const failures: string[] = []
    const family = lumenRegisteredFontFamily(
      LumenFontFamily.Inter,
      definition => registered.push(definition.family),
      failedFamily => failures.push(failedFamily)
    )

    expect(registered).toEqual([LumenFontFamily.Inter])
    expect(family).toBe(LumenFontFamily.Inter)
    expect(failures).toEqual([])
  })

  it('preserves host-owned families and the system selection without registering them', () => {
    const registered: string[] = []
    const failures: string[] = []
    const cases = [
      { value: '  Company Sans  ', expected: 'Company Sans' },
      { value: '', expected: '' },
      { value: ' \t', expected: '' }
    ]

    for (const { value, expected } of cases) {
      expect(
        lumenRegisteredFontFamily(
          value,
          definition => registered.push(definition.family),
          family => failures.push(family)
        )
      ).toBe(expected)
    }

    expect(registered).toEqual([])
    expect(failures).toEqual([])
  })

  it('falls back to the system font and reports only the failed catalog family', () => {
    const failures: string[] = []
    const family = lumenRegisteredFontFamily(
      LumenFontFamily.Manrope,
      () => {
        throw new Error('Native registration failed')
      },
      failedFamily => failures.push(failedFamily)
    )

    expect(family).toBe(LumenFontFamily.System)
    expect(failures).toEqual([LumenFontFamily.Manrope])
  })

  it('allows a later registration attempt after a failed attempt', () => {
    const failures: string[] = []
    let available = false
    const register = (): void => {
      if (!available) throw new Error('Font resources unavailable')
    }

    expect(lumenRegisteredFontFamily(LumenFontFamily.Inter, register, family => failures.push(family))).toBe('')
    available = true
    expect(lumenRegisteredFontFamily(LumenFontFamily.Inter, register, family => failures.push(family))).toBe(
      LumenFontFamily.Inter
    )
    expect(failures).toEqual([LumenFontFamily.Inter])
  })
})
