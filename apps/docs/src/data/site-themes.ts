import {
  harborThemeColors,
  monoThemeColors,
  presetThemeColors,
  readingThemeColors,
  santiThemeColors
} from './site-theme-colors'

export { themeStorageKey } from './theme-storage'

export const siteThemeFamilies = [
  {
    label: 'Lumen',
    value: 'lumen',
    preset: null,
    description: 'Clean surfaces, crisp ink, and violet accents.',
    colors: presetThemeColors('default')
  },
  {
    label: 'Lumen Classic',
    value: 'classic',
    preset: 'classic',
    description: 'The Lumen 5 warm paper, deep teal, and Montserrat identity.',
    colors: readingThemeColors('classic')
  },
  {
    label: 'Santi020k',
    value: 'santi020k',
    preset: null,
    description: 'Personal violet identity with expressive contrast.',
    colors: santiThemeColors
  },
  {
    label: 'Santi020k Mono',
    value: 'santi020k-mono',
    preset: null,
    description: 'Monochrome surfaces with strong ink actions.',
    colors: monoThemeColors
  },
  {
    label: 'Paper',
    value: 'paper',
    preset: 'paper',
    description: 'Warm paper, editorial typography, and burgundy ink.',
    colors: readingThemeColors('paper')
  },
  {
    label: 'Luminous',
    value: 'luminous',
    preset: 'luminous',
    description: 'Bright accents and softly illuminated surfaces.',
    colors: readingThemeColors('luminous')
  },
  {
    label: 'Voltage',
    value: 'voltage',
    preset: 'voltage',
    description: 'Bold contrast and energetic color.',
    colors: readingThemeColors('voltage')
  },
  {
    label: 'Studio',
    value: 'studio',
    preset: 'studio',
    description: 'Dense, quiet surfaces for pro tools.',
    colors: readingThemeColors('studio')
  },
  {
    label: 'Mono',
    value: 'mono',
    preset: 'mono',
    description: 'JetBrains Mono, square cards, and compact controls for developer tools.',
    colors: readingThemeColors('mono')
  },
  {
    label: 'Aura',
    value: 'aura',
    preset: 'aura',
    description: 'Gradient actions and glowing layers for AI and developer tools.',
    colors: readingThemeColors('aura')
  },
  {
    label: 'Dots',
    value: 'dots',
    preset: 'dots',
    description: 'Orange actions, pill controls and a fine dot grid.',
    colors: readingThemeColors('dots')
  },
  {
    label: 'Signal',
    value: 'signal',
    preset: 'signal',
    description: 'Clear structure with distinctive color signals.',
    colors: readingThemeColors('signal')
  },
  {
    label: 'Glass',
    value: 'glass',
    preset: 'glass',
    description: 'Translucent layers with depth and soft color.',
    colors: presetThemeColors('glass')
  },
  {
    label: 'Harbor',
    value: 'harbor',
    preset: 'example-harbor',
    description: 'A coastal teal community theme example.',
    colors: harborThemeColors
  }
] as const

type ThemeMode = 'light' | 'dark'

type ThemeFamily = (typeof siteThemeFamilies)[number]

export const siteTheme = (family: ThemeFamily, mode: ThemeMode) => ({
  family,
  key: `${family.value}-${mode}`,
  mode,
  rootTheme: `${family.value.startsWith('santi020k') ? family.value : 'lumen'}-${mode}`
})

export type SiteTheme = ReturnType<typeof siteTheme>

export const defaultThemeFamily = siteThemeFamilies[0]

// Older docs versions saved just the mode. Those preferences select the Lumen family.
export const siteThemePreferences: Record<string, SiteTheme> = {
  light: siteTheme(defaultThemeFamily, 'light'),
  dark: siteTheme(defaultThemeFamily, 'dark'),
  ...Object.fromEntries(
    siteThemeFamilies.flatMap(family =>
      (['light', 'dark'] as const).map(mode => {
        const theme = siteTheme(family, mode)

        return [theme.key, theme]
      })
    )
  )
}
