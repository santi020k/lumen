import { describe, expect, test as it } from 'vitest'

import {
  lumenIconAccessibilityLevel,
  lumenIconButtonCanPress,
  lumenIconButtonLoadingLabel,
  lumenIconButtonMetrics,
  lumenIconButtonOpacity,
  lumenIconColor,
  lumenIconSize
} from '../src/main/ets/components/Icon'
import { LumenControlSize, LumenTextTone } from '../src/main/ets/components/Styles'
import { LumenIconName, lumenIconVector } from '../src/main/ets/icons/Icons.generated'
import { LumenColors } from '../src/main/ets/tokens/Tokens.generated'

describe('shared icon artwork', () => {
  it('resolves every canonical name to finite nonempty vector geometry', () => {
    const names = Object.values(LumenIconName)

    expect(new Set(names).size).toBe(names.length)
    expect(names).toContain('check')
    expect(names).toContain('brand:github')

    for (const name of names) {
      const vector = lumenIconVector(name)

      expect(Number.isFinite(vector.dimension)).toBe(true)
      expect(vector.dimension).toBeGreaterThan(0)
      expect(Number.isFinite(vector.minX)).toBe(true)
      expect(Number.isFinite(vector.minY)).toBe(true)
      expect(vector.paths.length).toBeGreaterThan(0)

      for (const path of vector.paths) {
        expect(path.commands.length).toBeGreaterThan(0)
        expect(path.strokeWidth).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('preserves stroked Lucide paths and individually filled details', () => {
    expect(lumenIconVector(LumenIconName.Check).paths.every(path => !path.filled && path.strokeWidth === 2)).toBe(true)
    expect(lumenIconVector(LumenIconName.BrainCircuit).paths.some(path => path.filled && path.strokeWidth === 2)).toBe(
      true
    )
  })

  it('keeps brand artwork filled and centers a wide intrinsic viewport', () => {
    const vector = lumenIconVector(LumenIconName.BrandYoutube)

    expect(vector.paths.every(path => path.filled && path.strokeWidth === 0)).toBe(true)
    expect(vector.minX).toBe(0)
    expect(vector.minY).toBeLessThan(0)
  })

  it('falls back for unknown and adversarial-length names without changing the catalog', () => {
    const fallback = lumenIconVector(LumenIconName.CircleQuestionMark)

    expect(lumenIconVector('not-a-lumen-icon')).toEqual(fallback)
    expect(lumenIconVector('')).toEqual(fallback)
    expect(lumenIconVector('x'.repeat(100_000))).toEqual(fallback)
  })
})

describe('icon appearance', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'normalizes an invalid icon dimension %s',
    size => {
      expect(lumenIconSize(size)).toBe(20)
    }
  )

  it('preserves positive fractional vp dimensions', () => {
    expect(lumenIconSize(18.5)).toBe(18.5)
  })

  it.each([LumenColors.light, LumenColors.dark])('follows semantic colors and explicit tints', colors => {
    expect(lumenIconColor(colors, LumenTextTone.Default, '')).toBe(colors.ink)
    expect(lumenIconColor(colors, LumenTextTone.Danger, '  ')).toBe(colors.danger)
    expect(lumenIconColor(colors, LumenTextTone.Success, '#123456')).toBe('#123456')
  })

  it('exposes only explicitly named artwork to assistive technology', () => {
    expect(lumenIconAccessibilityLevel('')).toBe('no')
    expect(lumenIconAccessibilityLevel(' \n\t')).toBe('no')
    expect(lumenIconAccessibilityLevel('Saved')).toBe('yes')
  })
})

describe('icon-only action contract', () => {
  it('keeps small artwork inside a complete native touch target', () => {
    expect(lumenIconButtonMetrics(LumenControlSize.Sm)).toEqual({ iconSize: 16, targetSize: 44 })
    expect(lumenIconButtonMetrics(LumenControlSize.Md)).toEqual({ iconSize: 20, targetSize: 44 })
    expect(lumenIconButtonMetrics(LumenControlSize.Lg)).toEqual({ iconSize: 24, targetSize: 52 })
  })

  it('permits activation only for enabled, named, idle actions', () => {
    expect(lumenIconButtonCanPress('Save', false, false)).toBe(true)

    for (const disabled of [false, true]) {
      for (const loading of [false, true]) {
        expect(lumenIconButtonCanPress('', disabled, loading)).toBe(false)
        expect(lumenIconButtonCanPress(' \t', disabled, loading)).toBe(false)
      }
    }

    expect(lumenIconButtonCanPress('Save', true, false)).toBe(false)
    expect(lumenIconButtonCanPress('Save', false, true)).toBe(false)
    expect(lumenIconButtonCanPress('Save', true, true)).toBe(false)
  })

  it('preserves loading contrast while retaining disabled appearance', () => {
    expect(lumenIconButtonCanPress('Save', false, true)).toBe(false)
    expect(lumenIconButtonOpacity('Save', false)).toBe(1)
    expect(lumenIconButtonOpacity('Save', true)).toBeLessThan(1)
    expect(lumenIconButtonOpacity(' ', false)).toBeLessThan(1)
  })

  it('retains localized loading descriptions and a nonblank fallback', () => {
    expect(lumenIconButtonLoadingLabel('Cargando')).toBe('Cargando')
    expect(lumenIconButtonLoadingLabel(' ')).toBe('Loading')
  })
})
