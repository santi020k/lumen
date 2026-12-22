import { type LumenThemeFontId, lumenThemeFonts } from '@santi020k/lumen-react-native/fonts'
import { type FontFamilyDefinition, useFonts } from 'expo-font'
import { createContext } from 'react'
import { Platform } from 'react-native'

import { createPlaygroundTheme, type ThemePreset } from './playground-theme'

export type PlaygroundFontState = Readonly<Record<LumenThemeFontId, boolean>>

const unloadedFonts: PlaygroundFontState = {
  geist: false,
  inter: false,
  'jetbrains-mono': false,
  manrope: false,
  montserrat: false,
  'bricolage-grotesque': false
}

// Keep each family independent: a native host may register Inter while another family falls back.
// Web variable fonts retain their weight ranges; native Expo and the Harmony shim receive asset maps.
const fontSource = (id: LumenThemeFontId) => {
  const { family, source, weights } = lumenThemeFonts[id]
  const web: FontFamilyDefinition[] = [
    { fontDefinitions: [{ path: source, weight: `${weights[0]} ${weights[1]}` }], fontFamily: family }
  ]

  return Platform.OS === 'web' ? web : { [family]: source }
}

const sources = {
  geist: fontSource('geist'),
  inter: fontSource('inter'),
  'jetbrains-mono': fontSource('jetbrains-mono'),
  manrope: fontSource('manrope'),
  montserrat: fontSource('montserrat'),
  'bricolage-grotesque': fontSource('bricolage-grotesque')
}

export const PlaygroundFontsContext = createContext<PlaygroundFontState>(unloadedFonts)

/** Reports each family separately, so failed native registrations keep only that family on system text. */
export const usePlaygroundFonts = (): PlaygroundFontState => {
  const [geist, geistError] = useFonts(sources.geist)
  const [inter, interError] = useFonts(sources.inter)
  const [mono, monoError] = useFonts(sources['jetbrains-mono'])
  const [manrope, manropeError] = useFonts(sources.manrope)
  const [montserrat, montserratError] = useFonts(sources.montserrat)
  const [bricolage, bricolageError] = useFonts(sources['bricolage-grotesque'])

  return {
    geist: geist && geistError === null,
    inter: inter && interError === null,
    'jetbrains-mono': mono && monoError === null,
    manrope: manrope && manropeError === null,
    montserrat: montserrat && montserratError === null,
    'bricolage-grotesque': bricolage && bricolageError === null
  }
}

export const isPlaygroundFontLoaded = (preset: ThemePreset, fonts: PlaygroundFontState): boolean => {
  const family = createPlaygroundTheme(preset, 'light').appearance?.fontFamily
  const ids = ['geist', 'inter', 'jetbrains-mono', 'manrope', 'montserrat', 'bricolage-grotesque'] as const
  const id = ids.find(candidate => lumenThemeFonts[candidate].family === family)

  return id ? fonts[id] : true
}
