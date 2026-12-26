import { describe, expect, test as it } from 'vitest'

import {
  lumenCardHalftoneMetrics,
  resolveLumenCardHalftone,
  resolveLumenCardHalftoneOpacity,
  resolveLumenDefaultSkeletonPattern
} from './shared-recipes.js'
import { createLumenTheme, hasLumenDotsTreatments } from './theme.js'
import { auraTheme } from './themes/aura.js'
import { classicTheme } from './themes/classic.js'
import { dotsTheme } from './themes/dots.js'
import { luminousTheme } from './themes/luminous.js'
import { monoTheme } from './themes/mono.js'
import { paperTheme } from './themes/paper.js'
import { santi020kTheme } from './themes/santi020k.js'
import { signalTheme } from './themes/signal.js'
import { studioTheme } from './themes/studio.js'
import { voltageTheme } from './themes/voltage.js'

const otherThemes = [
  auraTheme,
  classicTheme,
  luminousTheme,
  monoTheme,
  paperTheme,
  santi020kTheme,
  signalTheme,
  studioTheme,
  voltageTheme
]

describe('Dots theme treatments', () => {
  it.each(['light', 'dark'] as const)('marks only the Dots theme, recolored or not, in %s', scheme => {
    expect(hasLumenDotsTreatments(createLumenTheme(scheme, { definition: dotsTheme }))).toBe(true)
    expect(
      hasLumenDotsTreatments(createLumenTheme(scheme, { colors: { brandSolid: '#0F766E' }, definition: dotsTheme }))
    ).toBe(true)
    // A spread with another palette keeps every Dots treatment.
    expect(
      hasLumenDotsTreatments(
        createLumenTheme(scheme, { definition: { ...dotsTheme, light: paperTheme.light, dark: paperTheme.dark } })
      )
    ).toBe(true)
    // Keeping the system font is still the Dots theme.
    expect(hasLumenDotsTreatments(createLumenTheme(scheme, { definition: { ...dotsTheme, typography: null } }))).toBe(
      true
    )

    for (const definition of otherThemes) {
      expect(hasLumenDotsTreatments(createLumenTheme(scheme, { definition }))).toBe(false)
    }

    expect(hasLumenDotsTreatments(createLumenTheme(scheme))).toBe(false)
    expect(hasLumenDotsTreatments(createLumenTheme(scheme, { preset: 'glass' }))).toBe(false)
    // The Dots colors on another theme's structure are not the Dots theme.
    expect(
      hasLumenDotsTreatments(
        createLumenTheme(scheme, { definition: { ...paperTheme, light: dotsTheme.light, dark: dotsTheme.dark } })
      )
    ).toBe(false)
  })

  it('keeps the marker through appearance overrides and spreads', () => {
    const theme = createLumenTheme('light', { appearance: { borderWidth: 2 }, definition: dotsTheme })

    expect(hasLumenDotsTreatments(theme)).toBe(true)
    expect(
      hasLumenDotsTreatments({ ...theme, appearance: { ...theme.appearance, borderWidth: 1, material: 'solid' } })
    ).toBe(true)
    expect(hasLumenDotsTreatments({})).toBe(false)
  })

  it.each([
    ['light', 0.3],
    ['dark', 0.38]
  ] as const)('fades brand halftone dots over the top band of standard cards in %s', (scheme, opacity) => {
    const theme = createLumenTheme(scheme, { definition: dotsTheme })
    const halftone = resolveLumenCardHalftone(theme, 'default')

    expect(halftone).toMatchObject({
      band: 16,
      color: dotsTheme[scheme].brandSolid,
      pitch: 6
    })
    expect(halftone?.diameter).toBeCloseTo(4.2)
    expect(halftone?.rows.map(row => row.y)).toEqual([3, 9, 15])
    expect(halftone?.rows[0]?.opacity).toBeCloseTo(opacity * (13 / 16))
    expect(halftone?.rows[2]?.opacity).toBeCloseTo(opacity / 16)
    expect(lumenCardHalftoneMetrics.band).toBe(16)
  })

  it('follows a recolored brand', () => {
    const theme = createLumenTheme('dark', { colors: { brandSolid: '#5EEAD4' }, definition: dotsTheme })

    expect(resolveLumenCardHalftone(theme, 'default')?.color).toBe('#5EEAD4')
  })

  it.each(['light', 'dark'] as const)('skips tonal, glass and high-contrast cards and other themes in %s', scheme => {
    const dots = createLumenTheme(scheme, { definition: dotsTheme })

    for (const variant of ['accent', 'destructive', 'muted', 'success', 'warning'] as const) {
      expect(resolveLumenCardHalftone(dots, variant)).toBeNull()
    }

    expect(resolveLumenCardHalftone(dots, 'default', true)).toBeNull()
    expect(
      resolveLumenCardHalftone(
        createLumenTheme(scheme, { appearance: { material: 'glass' }, definition: dotsTheme }),
        'default'
      )
    ).toBeNull()

    for (const definition of otherThemes) {
      expect(resolveLumenCardHalftone(createLumenTheme(scheme, { definition }), 'default')).toBeNull()
    }
  })

  it('fades each dot linearly and rejects invalid positions', () => {
    expect(resolveLumenCardHalftoneOpacity(0.3, 0, 16)).toBe(0.3)
    expect(resolveLumenCardHalftoneOpacity(0.3, 8, 16)).toBeCloseTo(0.15)
    expect(resolveLumenCardHalftoneOpacity(0.3, 16, 16)).toBe(0)
    expect(resolveLumenCardHalftoneOpacity(0.3, 40, 16)).toBe(0)
    expect(resolveLumenCardHalftoneOpacity(0.3, -1, 16)).toBe(0)
    expect(resolveLumenCardHalftoneOpacity(0.3, Number.NaN, 16)).toBe(0)
    expect(resolveLumenCardHalftoneOpacity(0.3, 4, 0)).toBe(0)
  })

  it.each(['light', 'dark'] as const)('defaults skeletons to dots only in the Dots theme in %s', scheme => {
    expect(resolveLumenDefaultSkeletonPattern(createLumenTheme(scheme, { definition: dotsTheme }))).toBe('dots')

    for (const definition of otherThemes) {
      expect(resolveLumenDefaultSkeletonPattern(createLumenTheme(scheme, { definition }))).toBe('solid')
    }

    expect(resolveLumenDefaultSkeletonPattern(createLumenTheme(scheme))).toBe('solid')
  })
})
