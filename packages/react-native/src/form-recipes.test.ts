import { readdirSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import {
  clampLumenDate,
  formatLumenDateDisplayValue,
  formatLumenDateInputValue,
  parseLumenDateInputValue,
  resolveLumenDateBounds,
  resolveLumenDatePickerValue,
  resolveLumenDateRangeEndChange,
  resolveLumenDateRangeStartChange,
  resolveLumenSearchFieldState,
  resolveLumenSwitchColors
} from './form-recipes.js'
import { createLumenTheme } from './theme.js'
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

const namedThemes = {
  aura: auraTheme,
  classic: classicTheme,
  dots: dotsTheme,
  luminous: luminousTheme,
  mono: monoTheme,
  paper: paperTheme,
  santi020k: santi020kTheme,
  signal: signalTheme,
  studio: studioTheme,
  voltage: voltageTheme
}

const switchThemes = (['light', 'dark'] as const).flatMap(scheme => [
  { name: 'default', scheme, theme: createLumenTheme(scheme) },
  ...Object.entries(namedThemes).map(([name, definition]) => ({
    name,
    scheme,
    theme: createLumenTheme(scheme, { definition })
  }))
])

/** The WCAG contrast ratio between two opaque `#RRGGBB` colors. */
const contrastRatio = (first: string, second: string): number => {
  const [lighter = 0, darker = 0] = [first, second]
    .map(color =>
      [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
        const channel = Number.parseInt(color.slice(1 + index * 2, 3 + index * 2), 16) / 255

        return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
      }, 0)
    )
    .sort((left, right) => right - left)

  return (lighter + 0.05) / (darker + 0.05)
}

describe('switch contrast', () => {
  it('measures every packaged theme', () => {
    const packaged = readdirSync(new URL('./themes', import.meta.url))
      .filter(file => file.endsWith('.generated.ts'))
      .map(file => file.replace('.generated.ts', ''))

    expect(Object.keys(namedThemes).sort()).toEqual(packaged.sort())
  })

  // WCAG 1.4.11 asks for 3:1 between a control's parts and what they sit on.
  it.each(switchThemes)('keeps the unchecked $name $scheme switch at 3:1', ({ theme }) => {
    const { colors } = theme
    const { knob, track, trackBorder } = resolveLumenSwitchColors(theme, false)

    expect(contrastRatio(knob, track)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(trackBorder, track)).toBeGreaterThanOrEqual(3)

    // iOS and Android switches draw no edge, so the knob must also stand out from the page.
    for (const background of [colors.canvas, colors.surface, colors.surfaceMuted, colors.surfaceStrong]) {
      expect(contrastRatio(trackBorder, background)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(knob, background)).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(switchThemes)('keeps the checked $name $scheme knob at 3:1', ({ theme }) => {
    const { knob, track } = resolveLumenSwitchColors(theme, true)

    expect(contrastRatio(knob, track)).toBeGreaterThanOrEqual(3)
  })
})

describe('Lumen React Native form component recipes', () => {
  it('shows the clear action only for editable non-empty queries', () => {
    expect(resolveLumenSearchFieldState('lumen', true)).toEqual({ showClearAction: true })
    expect(resolveLumenSearchFieldState('', true).showClearAction).toBe(false)
    expect(resolveLumenSearchFieldState('lumen', false)).toEqual({ showClearAction: false })
  })

  it('normalizes and clamps picker dates to inclusive bounds', () => {
    const minimum = new Date(2026, 7, 10)
    const maximum = new Date(2026, 7, 20)

    expect(clampLumenDate(new Date(2026, 7, 5, 18), minimum, maximum)).toEqual(minimum)
    expect(clampLumenDate(new Date(2026, 7, 15, 18), minimum, maximum)).toEqual(new Date(2026, 7, 15))
    expect(resolveLumenDatePickerValue(null, minimum, maximum, new Date(2026, 7, 25))).toEqual(maximum)
    expect(resolveLumenDateBounds(maximum, minimum)).toEqual({
      maximumDate: maximum,
      minimumDate: maximum
    })
    expect(resolveLumenDateBounds(new Date(Number.NaN), maximum)).toEqual({ maximumDate: maximum })
    expect(resolveLumenDateBounds(minimum, new Date(Number.NaN))).toEqual({ minimumDate: minimum })
    expect(resolveLumenDatePickerValue(new Date(Number.NaN), minimum, maximum, minimum)).toEqual(minimum)
  })

  it('uses the placeholder without formatting an invalid controlled date', () => {
    const formatter = (date: Date): string => date.toISOString()

    expect(formatLumenDateDisplayValue(new Date(Number.NaN), 'Select a date', formatter)).toBe('Select a date')
  })

  it('keeps a controlled date range ordered as either boundary changes', () => {
    const initial = {
      end: new Date(2026, 7, 12),
      start: new Date(2026, 7, 10)
    }
    const movedStart = resolveLumenDateRangeStartChange(initial, new Date(2026, 7, 15))

    expect(movedStart).toEqual({
      end: new Date(2026, 7, 15),
      start: new Date(2026, 7, 15)
    })
    expect(resolveLumenDateRangeEndChange(movedStart, new Date(2026, 7, 8))).toEqual(movedStart)
  })

  it('round-trips valid browser date input without timezone conversion', () => {
    expect(formatLumenDateInputValue(new Date(2026, 7, 26, 23, 45))).toBe('2026-08-26')
    expect(parseLumenDateInputValue('2026-08-26')).toEqual(new Date(2026, 7, 26))
    expect(parseLumenDateInputValue('2026-02-30')).toBeNull()
    expect(parseLumenDateInputValue('08/26/2026')).toBeNull()
  })
})
