import { createLumenTheme, type LumenTheme, type LumenThemeDefinition } from '@santi020k/lumen-react-native'
import { type LumenFontAsset, lumenThemeFonts } from '@santi020k/lumen-react-native/fonts'
import { auraTheme } from '@santi020k/lumen-react-native/themes/aura'
import { classicTheme } from '@santi020k/lumen-react-native/themes/classic'
import { dotsTheme } from '@santi020k/lumen-react-native/themes/dots'
import { luminousTheme } from '@santi020k/lumen-react-native/themes/luminous'
import { monoTheme } from '@santi020k/lumen-react-native/themes/mono'
import { paperTheme } from '@santi020k/lumen-react-native/themes/paper'
import { santi020kTheme } from '@santi020k/lumen-react-native/themes/santi020k'
import { signalTheme } from '@santi020k/lumen-react-native/themes/signal'
import { studioTheme } from '@santi020k/lumen-react-native/themes/studio'
import { voltageTheme } from '@santi020k/lumen-react-native/themes/voltage'

export type ThemePreset = (typeof themePresetOptions)[number]['value']

export type PlaygroundColorScheme = 'dark' | 'light'

/** Every appearance the React Native adapter ships, in the shared playground order. */
export const themePresetOptions = [
  { description: 'Cool surfaces, ink actions, violet accents and Inter.', label: 'Lumen', value: 'lumen' },
  {
    description: 'Warm paper, teal actions, Montserrat and fully bordered cards without shadows.',
    label: 'Classic',
    value: 'classic'
  },
  { description: 'Rounder corners with the optional glass material.', label: 'Glass', value: 'glass' },
  { description: 'Warm paper, serif titles and burgundy ink.', label: 'Paper', value: 'paper' },
  { description: 'Bright accents, pill buttons, soft depth and Manrope.', label: 'Luminous', value: 'luminous' },
  { description: 'Bold contrast, compact density, hairline rings and Inter.', label: 'Voltage', value: 'voltage' },
  { description: 'Offset outlines, strong color and Bricolage Grotesque.', label: 'Signal', value: 'signal' },
  {
    description: 'Quiet grays, ink actions, blue focus, flat bordered cards, compact density and Inter.',
    label: 'Studio',
    value: 'studio'
  },
  { description: 'Square corners, compact controls, flat cards and JetBrains Mono.', label: 'Mono', value: 'mono' },
  { description: 'Geist, violet-to-blue gradient actions and glow elevation.', label: 'Aura', value: 'aura' },
  { description: 'Porcelain or near-black surfaces, orange actions and pill controls.', label: 'Dots', value: 'dots' },
  { description: 'Ink buttons and violet accents.', label: 'santi020k', value: 'santi020k' }
] as const

export type ThemePresetOption = (typeof themePresetOptions)[number]

export const isThemePreset = (value: string | undefined): value is ThemePreset =>
  themePresetOptions.some(option => option.value === value)

export const getThemePresetOption = (preset: ThemePreset): ThemePresetOption =>
  themePresetOptions.find(option => option.value === preset) ?? themePresetOptions[0]

type NamedThemePreset = Exclude<ThemePreset, 'glass' | 'lumen'>

const namedThemes = {
  aura: auraTheme,
  dots: dotsTheme,
  classic: classicTheme,
  luminous: luminousTheme,
  mono: monoTheme,
  paper: paperTheme,
  santi020k: santi020kTheme,
  signal: signalTheme,
  studio: studioTheme,
  voltage: voltageTheme
} satisfies Record<NamedThemePreset, LumenThemeDefinition>

/** Named definitions; the app registers their bundled typography before it renders themed text. */
// Retained for the Harmony host shim's exact Inter registration contract.
export const playgroundFontSources: Record<string, LumenFontAsset> = {
  [lumenThemeFonts.inter.family]: lumenThemeFonts.inter.source
}

export interface PlaygroundThemeOptions {
  /**
   * Whether the bundled theme fonts are registered. Until they are, text uses the system font, so it
   * never names an unregistered family (a serif fallback on the web, a warning in Expo).
   */
  fontsLoaded?: boolean
}

// The playground registers every bundled family, so its themes opt in to them.
const createPresetTheme = (preset: ThemePreset, scheme: PlaygroundColorScheme): LumenTheme => {
  if (preset === 'lumen') return createLumenTheme(scheme, { fonts: 'bundled' })

  if (preset === 'glass') return createLumenTheme(scheme, { fonts: 'bundled', preset })

  return createLumenTheme(scheme, { definition: namedThemes[preset], fonts: 'bundled' })
}

export const createPlaygroundTheme = (
  preset: ThemePreset,
  scheme: PlaygroundColorScheme,
  { fontsLoaded = true }: PlaygroundThemeOptions = {}
): LumenTheme => {
  const theme = createPresetTheme(preset, scheme)

  if (fontsLoaded || !theme.appearance) return theme

  return { ...theme, appearance: { ...theme.appearance, androidFontFamily: undefined, fontFamily: undefined } }
}

// A local example of a theme that shares the application's foundation and owns its actions.
export const harborTheme = {
  light: { brand: '#0D6769', brandSolid: '#0D6769', brandSoft: '#D7EFEE', onBrand: '#FFFFFF' },
  dark: { brand: '#80DBD3', brandSolid: '#80DBD3', brandSoft: '#204646', onBrand: '#0D2326' },
  radii: { sm: 6, md: 12, lg: 16 }
} satisfies LumenThemeDefinition
