import {
  createLumenPalette,
  exportLumenPaletteCss,
  type LumenPaletteSeeds,
  lumenPaletteStarters
} from '@santi020k/lumen-core'

// Generated palettes (Lumen 6) recolor any style preset. Starters reproduce the retired color-only themes.
export const paletteStarters = { field: 'Field', clay: 'Clay', kinjar: 'KinJar' } as const
export type PaletteStarter = keyof typeof paletteStarters
export type BrandColor = `#${string}`
export type Palette = PaletteStarter | BrandColor

export const isPaletteStarter = (value: unknown): value is PaletteStarter =>
  typeof value === 'string' && Object.hasOwn(paletteStarters, value)

/** A lowercase `#rrggbb` color, as a native color input reports it. */
export const isBrandColor = (value: unknown): value is BrandColor =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/u.test(value)

export const isPalette = (value: unknown): value is Palette => isPaletteStarter(value) || isBrandColor(value)

/** The `data-lumen-palette` name: the starter's own name, or `brand` for a custom brand color. */
/** Each custom color gets its own name, so palettes exported from different colors can share one app. */
export const paletteName = (palette: Palette) => (isPaletteStarter(palette) ? palette : `brand-${palette.slice(1)}`)

export const paletteLabel = (palette: Palette) =>
  isPaletteStarter(palette) ? `${paletteStarters[palette]} palette` : `brand palette (${palette})`

export const paletteSeeds = (palette: Palette): LumenPaletteSeeds =>
  isPaletteStarter(palette) ? { ...lumenPaletteStarters[palette].seeds } : { brand: palette }

/** Contrast-checked light and dark CSS for `data-lumen-palette`, from the bundled Lumen 6 generator. */
export const paletteCss = (palette: Palette) =>
  exportLumenPaletteCss(paletteName(palette), createLumenPalette(paletteSeeds(palette)))
