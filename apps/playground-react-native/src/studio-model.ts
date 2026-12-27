import { componentNames } from './playground-model'

/**
 * The studio pages Home opens with a back button. They sit on top of the Home destination, so the
 * four navigation destinations and their launch links stay unchanged; `?studio=dots` opens one directly.
 */
export const studioPages = ['dots', 'motion', 'photos', 'data', 'appearance'] as const

export type StudioPage = (typeof studioPages)[number]

export const isStudioPage = (value: string): value is StudioPage => studioPages.some(page => page === value)

export type PlaygroundLocale = 'en' | 'es'

export const isPlaygroundLocale = (value: string): value is PlaygroundLocale => value === 'en' || value === 'es'

/** The release the Home hero and "New in" section describe. Curated by hand for each minor release. */
export const studioReleaseMark = '7.2'

/** Catalog entries highlighted on Home for this release, each opening its component detail. */
export const newInReleaseComponents = [
  'Swipe card',
  'Animated number',
  'Entrance',
  'Banner',
  'Stat group',
  'Phone input'
] as const

export type NewInReleaseComponent = (typeof newInReleaseComponents)[number]

/** Shortcuts stay short, so Home remains a launcher rather than a second catalog. */
export const recentComponentLimit = 4

/** Adds or removes one catalog entry, ignoring names the catalog doesn't know. */
export const toggleFavoriteComponent = (favorites: readonly string[], name: string): readonly string[] => {
  if (!componentNames.includes(name)) return favorites

  return favorites.includes(name) ? favorites.filter(item => item !== name) : [...favorites, name]
}

/** Moves the opened entry to the front, without duplicates, and keeps the newest few. */
export const recordRecentComponent = (recent: readonly string[], name: string): readonly string[] => {
  if (!componentNames.includes(name)) return recent

  return [name, ...recent.filter(item => item !== name)].slice(0, recentComponentLimit)
}

/** Recent entries that aren't already favorites, so one name never appears twice in the shortcuts. */
export const getRecentShortcuts = (recent: readonly string[], favorites: readonly string[]): readonly string[] =>
  recent.filter(name => !favorites.includes(name))

/** Image-comparison positions stay between 0 and 1 and step in tenths from the studio buttons. */
export const stepComparison = (value: number, direction: -1 | 1): number =>
  Math.round(Math.min(1, Math.max(0, (Number.isFinite(value) ? value : 0.5) + direction * 0.1)) * 10) / 10

/** A deterministic sample series for the Data studio: replaying it advances one week at a time. */
export const createDataSeries = (week: number): readonly number[] => {
  const offset = ((Math.trunc(week) % 7) + 7) % 7

  return Array.from({ length: 7 }, (_, index) => 30 + (((index + offset) * 37) % 50))
}

export const studioTextScales = { default: 1, large: 1.3, largest: 1.6 } as const

export type StudioTextScale = keyof typeof studioTextScales

export const isStudioTextScale = (value: string): value is StudioTextScale =>
  value === 'default' || value === 'large' || value === 'largest'

export interface StudioFontSizes {
  '2xl': number
  lg: number
  md: number
  sm: number
  xl: number
  xs: number
}

/** Scales every theme font size for the large-text preview, rounded to whole points. */
export const scaleStudioFontSizes = (sizes: StudioFontSizes, scale: StudioTextScale): StudioFontSizes => {
  const factor = studioTextScales[scale]

  return {
    '2xl': Math.round(sizes['2xl'] * factor),
    lg: Math.round(sizes.lg * factor),
    md: Math.round(sizes.md * factor),
    sm: Math.round(sizes.sm * factor),
    xl: Math.round(sizes.xl * factor),
    xs: Math.round(sizes.xs * factor)
  }
}

/** The latest value of a series as a 0-100 gauge reading. */
export const getSeriesGaugeValue = (series: readonly number[]): number =>
  Math.min(100, Math.max(0, series[series.length - 1] ?? 0))
