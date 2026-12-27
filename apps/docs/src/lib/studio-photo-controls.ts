import type { DotComposition } from '@santi020k/lumen-core/dot-studio'
import { afterglowImageStyle } from './studio-presets.js'

/**
 * Composition field for the Afterglow flow angle in degrees, 0 pointing right.
 * Kept separate because `direction` is already the scene transition direction.
 */
export const flowDirectionKey = 'flowDirection'

/** Detailed image settings, grouped as they appear under Source. */
export const photoControls = [
  { key: 'saturation', label: 'Saturation', group: 'palette', unit: '%', min: 0, max: 2, step: 0.01, initial: 1 },
  { key: 'tint', label: 'Palette tint', group: 'palette', unit: '%', min: 0, max: 1, step: 0.01, initial: 0 },
  { key: 'bloomTint', label: 'Bloom tint', group: 'palette', unit: '%', min: 0, max: 1, step: 0.01, initial: 1 },
  { key: 'exposure', label: 'Exposure', group: 'light', unit: '×', min: 0.25, max: 3, step: 0.01, initial: 1 },
  { key: 'contrast', label: 'Contrast', group: 'light', unit: '×', min: 0.5, max: 2, step: 0.01, initial: 1 },
  { key: 'brilliance', label: 'Bright centers', group: 'light', unit: '%', min: 0, max: 1, step: 0.01, initial: 0 },
  { key: 'bloom', label: 'Bloom', group: 'light', unit: '%', min: 0, max: 1, step: 0.01, initial: 0 },
  { key: 'cutoff', label: 'Remove shadows', group: 'light', unit: '%', min: 0, max: 1, step: 0.01, initial: 0 },
  { key: 'backdrop', label: 'Fade background', group: 'light', unit: '%', min: 0, max: 1, step: 0.01, initial: 0 },
  { key: flowDirectionKey, label: 'Direction', group: 'flow', unit: '°', min: 0, max: 360, step: 1, initial: 0 },
  { key: 'flow', label: 'Flow', group: 'flow', unit: '%', min: 0, max: 1, step: 0.01, initial: 0 },
  { key: 'dispersion', label: 'Dispersion', group: 'flow', unit: '%', min: 0, max: 1, step: 0.01, initial: 0 }
] as const

export type PhotoControl = (typeof photoControls)[number]

export const photoGroups = [
  { id: 'palette', title: 'Palette' },
  { id: 'light', title: 'Light' },
  { id: 'flow', title: 'Direction and flow' }
] as const

export const photoControlText = ({ unit }: Pick<PhotoControl, 'unit'>, value: number) => {
  if (unit === '×') return `${value}×`
  if (unit === '°') return `${Math.round(value)}°`
  return `${Math.round(value * 100)}%`
}

type PaletteFields = Pick<DotComposition, 'colors' | 'tint' | 'saturation' | 'bloomTint'>
type PaletteSource = Pick<DotComposition, 'imageStyle' | 'colors' | 'tint' | 'saturation' | 'bloomTint'>

/** Image palettes. Each only sets the existing grading fields, so every value stays editable. */
export const imagePalettes = {
  gold: { colors: ['#5a2a00', '#ffab3d', '#fff0c2'], tint: 0.7, saturation: 1.1, bloomTint: 0.85 },
  ultraviolet: { colors: ['#2b0b7a', '#8a3dff', '#ff5ad8'], tint: 0.72, saturation: 1.15, bloomTint: 0.9 },
  monochrome: { colors: ['#1c1c1f', '#a3a3a8', '#ffffff'], tint: 0, saturation: 0, bloomTint: 0 }
} satisfies Record<string, Required<PaletteFields>>

export const imagePaletteIds = ['original', 'gold', 'ultraviolet', 'monochrome', 'custom'] as const
export type ImagePaletteId = (typeof imagePaletteIds)[number]

export const readImagePalette = (value: unknown): ImagePaletteId =>
  imagePaletteIds.find(id => id === value) ?? 'original'

/** The import look. Afterglow restores its style and photos get neutral grading with their own colors. */
export const originalPalette = (art: Pick<DotComposition, 'imageStyle' | 'colors'>): Required<PaletteFields> =>
  art.imageStyle === 'afterglow'
    ? {
        colors: [...afterglowImageStyle.colors],
        tint: 0,
        saturation: afterglowImageStyle.saturation,
        bloomTint: afterglowImageStyle.bloomTint
      }
    : { colors: [...art.colors], tint: 0, saturation: 1, bloomTint: 1 }

/** Lowest tint that makes the three color stops visible when choosing Custom. */
const customTint = 0.6

const matches = (art: PaletteSource, palette: Required<PaletteFields>) =>
  palette.colors.join() === art.colors.join() &&
  palette.tint === (art.tint ?? 0) &&
  palette.saturation === (art.saturation ?? 1) &&
  palette.bloomTint === (art.bloomTint ?? 1)

/** Palette shown for an image. Any edit away from a preset reads as Custom. */
export const matchImagePalette = (art: PaletteSource): ImagePaletteId => {
  if (matches(art, originalPalette(art))) return 'original'
  return (['gold', 'ultraviolet', 'monochrome'] as const).find(id => matches(art, imagePalettes[id])) ?? 'custom'
}

/**
 * Custom keeps existing edits. Leaving a preset starts from its stops at neutral strength, so the
 * result can't match that preset again. Gray Monochrome stops start from the Afterglow colors.
 */
const customPalette = (art: PaletteSource): PaletteFields => {
  const tint = Math.max(art.tint ?? 0, customTint)
  const current = matchImagePalette(art)
  if (current === 'original' || current === 'custom') return { colors: [...art.colors], tint }
  const colors = current === 'monochrome' ? afterglowImageStyle.colors : art.colors
  return { colors: [...colors], tint, saturation: 1, bloomTint: 1 }
}

/** Grading fields for a palette choice. Pixels, density, light and flow stay untouched. */
export const imagePalette = (art: PaletteSource, id: ImagePaletteId): PaletteFields => {
  if (id === 'original') {
    const base = originalPalette(art)
    if (art.imageStyle !== 'afterglow' && Object.values(imagePalettes).some(p => p.colors.join() === art.colors.join()))
      base.colors = ['#9581ff', '#ff76cd', '#60efe4']
    return base
  }
  if (id === 'custom') return customPalette(art)
  const palette = imagePalettes[id]
  return { ...palette, colors: [...palette.colors] }
}
