import { expect, test } from 'vitest'

import { hslTokenToHexColor } from './figma.js'
import { getLumenStatToneClassName, lumenStatTones } from './stat.js'
import { lumenCssColorTokens } from './tokens.js'

test('stat tones map to modifier classes and keep default and unknown values unchanged', () => {
  expect(lumenStatTones).toEqual(['default', 'success', 'warning', 'danger', 'brand'])
  expect(getLumenStatToneClassName('success')).toBe('ui-stat--tone-success')
  expect(getLumenStatToneClassName('warning')).toBe('ui-stat--tone-warning')
  expect(getLumenStatToneClassName('danger')).toBe('ui-stat--tone-danger')
  expect(getLumenStatToneClassName('brand')).toBe('ui-stat--tone-brand')
  expect(getLumenStatToneClassName('default')).toBeUndefined()
  expect(getLumenStatToneClassName(undefined)).toBeUndefined()
  expect(getLumenStatToneClassName('accent')).toBeUndefined()
  expect(getLumenStatToneClassName('success ui-injected')).toBeUndefined()
})

type Rgb = readonly [number, number, number]

const toRgb = (token: string): Rgb => {
  const hex = hslTokenToHexColor(token)

  const channel = (start: number) => Number.parseInt(hex.slice(start, start + 2), 16)

  return [channel(1), channel(3), channel(5)]
}

// Mirrors `color-mix(in srgb, status 55%, ink)` from the canonical Stat tone styles.
const mix = (status: Rgb, ink: Rgb, weight: number): Rgb => [
  status[0] * weight + ink[0] * (1 - weight),
  status[1] * weight + ink[1] * (1 - weight),
  status[2] * weight + ink[2] * (1 - weight)
]

const luminance = (rgb: Rgb): number => {
  const [red = 0, green = 0, blue = 0] = rgb.map(channel => {
    const value = channel / 255

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

const contrast = (foreground: Rgb, background: Rgb): number => {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)

  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05)
}

test.each([['light', lumenCssColorTokens.light], ['dark', lumenCssColorTokens.dark]] as const)(
  'stat status tones meet WCAG AA text contrast on stat surfaces in %s mode',
  (_scheme, colors) => {
    const ink = toRgb(colors.ink)

    for (const background of [colors.surface, colors.canvas]) {
      for (const status of [colors.success, colors.warning, colors.danger]) {
        expect(contrast(mix(toRgb(status), ink, 0.55), toRgb(background))).toBeGreaterThanOrEqual(4.5)
      }

      expect(contrast(toRgb(colors.brand), toRgb(background))).toBeGreaterThanOrEqual(4.5)
    }
  }
)
