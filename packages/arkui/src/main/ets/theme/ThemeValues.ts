import { type LumenColorPalette, LumenColors } from '../tokens/Tokens.generated'

import { LumenNamedThemes } from './NamedThemes.generated'

export enum LumenColorSchemePreference {
  System,
  Light,
  Dark
}

/** The resolved palette and scheme that `LumenTheme` provides to Lumen components. */
export class LumenThemeValues {
  readonly colors: LumenColorPalette
  readonly isDark: boolean
  readonly fontFamily: string
  readonly headingFamily: string
  readonly dots: boolean

  constructor(colors: LumenColorPalette, isDark: boolean, fontFamily = '', headingFamily = '') {
    this.colors = colors

    this.isDark = isDark
    this.dots = colors === LumenNamedThemes.Dots.light || colors === LumenNamedThemes.Dots.dark
    this.fontFamily = fontFamily
    this.headingFamily = headingFamily.trim() || fontFamily
  }
}

export const resolveLumenIsDark = (preference: LumenColorSchemePreference, systemIsDark: boolean): boolean => {
  if (preference === LumenColorSchemePreference.Dark) return true

  if (preference === LumenColorSchemePreference.Light) return false

  return systemIsDark
}

export const lumenThemeValues = (
  isDark: boolean,
  lightColors: LumenColorPalette = LumenColors.light,
  darkColors: LumenColorPalette = LumenColors.dark,
  fontFamily = '',
  headingFamily = ''
): LumenThemeValues => new LumenThemeValues(isDark ? darkColors : lightColors, isDark, fontFamily, headingFamily)
