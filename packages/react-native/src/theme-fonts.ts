// Asset references stay in this optional entrypoint so apps bundle the fonts only when they import it.
import bricolageGrotesqueAsset from '../fonts/BricolageGrotesque.ttf'
import geistAsset from '../fonts/Geist.ttf'
import interAsset from '../fonts/Inter.ttf'
import jetBrainsMonoAsset from '../fonts/JetBrainsMono.ttf'
import manropeAsset from '../fonts/Manrope.ttf'
import montserratAsset from '../fonts/Montserrat.ttf'

import type { LumenThemeDefinition, LumenThemeFontId } from './theme.js'

/** A Metro asset reference, the value `require('./Font.ttf')` returns in a React Native bundle. */
export type LumenFontAsset = number

export type { LumenThemeFontId } from './theme.js'

/** A bundled OFL variable font. Register `source` under `family` so themed text can resolve it. */
export interface LumenThemeFont {
  family: string
  file: string
  source: LumenFontAsset
  /** Inclusive variable weight range. */
  weights: readonly [number, number]
}

export const lumenThemeFonts: Readonly<Record<LumenThemeFontId, LumenThemeFont>> = {
  'bricolage-grotesque': {
    family: 'Bricolage Grotesque',
    file: 'BricolageGrotesque.ttf',
    source: bricolageGrotesqueAsset,
    weights: [200, 800]
  },
  geist: { family: 'Geist', file: 'Geist.ttf', source: geistAsset, weights: [100, 900] },
  inter: { family: 'Inter', file: 'Inter.ttf', source: interAsset, weights: [100, 900] },
  'jetbrains-mono': {
    family: 'JetBrains Mono',
    file: 'JetBrainsMono.ttf',
    source: jetBrainsMonoAsset,
    weights: [100, 800]
  },
  manrope: { family: 'Manrope', file: 'Manrope.ttf', source: manropeAsset, weights: [200, 800] },
  montserrat: { family: 'Montserrat', file: 'Montserrat.ttf', source: montserratAsset, weights: [100, 900] }
}

// Definitions can come from untyped JavaScript, so only own catalog keys resolve.
const isLumenThemeFontId = (font: string | undefined): font is LumenThemeFontId => {
  if (font === undefined) return false

  return Object.hasOwn(lumenThemeFonts, font)
}

/**
 * Font sources keyed by the `fontFamily` each definition renders, ready for
 * `useFonts(...)` or `Font.loadAsync(...)` from `expo-font`. Pass whole definitions or only their
 * `typography`. Definitions without bundled typography, such as named themes that keep the system
 * font, contribute nothing, so the result can be empty.
 */
export const lumenThemeFontSources = (
  ...definitions: readonly Partial<LumenThemeDefinition>[]
): Record<string, LumenFontAsset> => {
  const sources: Record<string, LumenFontAsset> = {}

  for (const { typography } of definitions) {
    if (!typography || !isLumenThemeFontId(typography.font)) continue

    sources[typography.family] = lumenThemeFonts[typography.font].source
  }

  return sources
}
