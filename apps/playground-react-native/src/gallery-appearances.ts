// cspell:words Sólido Tintado Contorno Compacto Redondeado Tarjeta seleccionable Fila descriptiva Anillo Mosaicos
// cspell:words iconos Subrayado Píldora icono texto insignia Ancho Estándar Unidos Separados Continuo pasos límites
// cspell:words Estrellas Corazones Números Relleno Mínimo Riel Iconos
import type { PlaygroundLocale } from './studio-model'

export const appearances = {
  Checkbox: ['solid', 'tinted', 'outlined', 'compact', 'rounded', 'circular', 'card', 'descriptive'],
  'Radio group': ['ring', 'solid', 'trailing', 'row', 'tile', 'icon', 'horizontal'],
  Rating: ['stars', 'hearts', 'numbers'],
  'Segmented control': ['compact', 'fill', 'icons'],
  Slider: ['continuous', 'stepped', 'labeled'],
  Tabs: ['track', 'underline', 'pill', 'icons', 'iconLabel', 'badge', 'fill'],
  'Text field': ['outlined', 'filled', 'minimal'],
  Toggle: ['standard', 'compact', 'icon'],
  'Toggle group': ['connected', 'separated', 'pill']
} as const

export type ControlName = keyof typeof appearances

type AppearanceId<Name extends ControlName> = (typeof appearances)[Name][number]

interface LocalizedTitle {
  en: string
  es: string
}

/** A readable, localized name for every appearance, matching the SwiftUI gallery. */
export const appearanceTitles: { [Name in ControlName]: Record<AppearanceId<Name>, LocalizedTitle> } = {
  Checkbox: {
    solid: { en: 'Solid', es: 'Sólido' },
    tinted: { en: 'Tinted', es: 'Tintado' },
    outlined: { en: 'Outlined', es: 'Contorno' },
    compact: { en: 'Compact', es: 'Compacto' },
    rounded: { en: 'Rounded', es: 'Redondeado' },
    circular: { en: 'Circular', es: 'Circular' },
    card: { en: 'Selectable card', es: 'Tarjeta seleccionable' },
    descriptive: { en: 'Descriptive row', es: 'Fila descriptiva' }
  },
  'Radio group': {
    ring: { en: 'Ring', es: 'Anillo' },
    solid: { en: 'Solid', es: 'Sólido' },
    trailing: { en: 'Trailing', es: 'Al final' },
    row: { en: 'Row', es: 'Fila' },
    tile: { en: 'Tiles', es: 'Mosaicos' },
    icon: { en: 'With icons', es: 'Con iconos' },
    horizontal: { en: 'Horizontal', es: 'Horizontal' }
  },
  Rating: {
    stars: { en: 'Stars', es: 'Estrellas' },
    hearts: { en: 'Hearts', es: 'Corazones' },
    numbers: { en: 'Numbers', es: 'Números' }
  },
  'Segmented control': {
    compact: { en: 'Compact', es: 'Compacto' },
    fill: { en: 'Fill', es: 'Relleno' },
    icons: { en: 'Icons', es: 'Iconos' }
  },
  Slider: {
    continuous: { en: 'Continuous', es: 'Continuo' },
    stepped: { en: 'Stepped', es: 'Por pasos' },
    labeled: { en: 'Labeled', es: 'Con límites' }
  },
  Tabs: {
    track: { en: 'Track', es: 'Riel' },
    underline: { en: 'Underline', es: 'Subrayado' },
    pill: { en: 'Pill', es: 'Píldora' },
    icons: { en: 'Icon only', es: 'Solo icono' },
    iconLabel: { en: 'Icon and label', es: 'Icono y texto' },
    badge: { en: 'With badge', es: 'Con insignia' },
    fill: { en: 'Full width', es: 'Ancho completo' }
  },
  'Text field': {
    outlined: { en: 'Outlined', es: 'Contorno' },
    filled: { en: 'Filled', es: 'Relleno' },
    minimal: { en: 'Minimal', es: 'Mínimo' }
  },
  Toggle: {
    standard: { en: 'Standard', es: 'Estándar' },
    compact: { en: 'Compact', es: 'Compacto' },
    icon: { en: 'With icon', es: 'Con icono' }
  },
  'Toggle group': {
    connected: { en: 'Connected', es: 'Unidos' },
    separated: { en: 'Separated', es: 'Separados' },
    pill: { en: 'Pill', es: 'Píldora' }
  }
}

export const hasAppearance = (name: string): name is ControlName => Object.keys(appearances).includes(name)

const clampIndex = (index: number, count: number): number => Math.min(Math.max(index, 0), Math.max(count - 1, 0))

/** The appearance id at `index`, falling back to the first one. */
export const getAppearanceId = (name: ControlName, index: number): string => {
  const choices: readonly string[] = appearances[name]

  return choices[clampIndex(index, choices.length)] ?? ''
}

/** The localized name of the appearance at `index`. */
export const getAppearanceTitle = (name: ControlName, index: number, locale: PlaygroundLocale): string => {
  const titles: Readonly<Record<string, LocalizedTitle>> = appearanceTitles[name]

  return titles[getAppearanceId(name, index)]?.[locale] ?? ''
}

/** "2 of 9": the chosen look's position, clamped to the list. */
export const getAppearancePosition = (index: number, count: number, locale: PlaygroundLocale): string => {
  const shown = clampIndex(index, count) + 1

  return locale === 'es' ? `${shown} de ${count}` : `${shown} of ${count}`
}

/**
 * The look compared beside the selected one. It never repeats the selected look: an invalid or
 * duplicate choice moves to the next look in the list.
 */
export const getComparisonIndex = (selected: number, other: number, count: number): number => {
  if (count < 2) return selected
  if (Number.isInteger(other) && other >= 0 && other < count && other !== selected) return other

  return (selected + 1) % count
}

/** Choosing a look that is already compared swaps the two, so the pair stays distinct. */
export const selectAppearance = (
  next: number,
  current: { compared: number; selected: number },
  count: number
): { compared: number; selected: number } => {
  const selected = clampIndex(next, count)
  const compared = selected === current.compared ? current.selected : current.compared

  return { compared: getComparisonIndex(selected, compared, count), selected }
}

/** Day, Week and Month, shared by the Tabs and Segmented control samples. */
export const galleryRanges = ['day', 'week', 'month'] as const

export type GalleryRange = (typeof galleryRanges)[number]

/**
 * One card's live sample values. Both compared looks read and write the same state, so the
 * comparison always shows what the person just set, and Reset returns to `initialGallerySample`.
 */
export interface GallerySample {
  /** The first of the checkbox pair starts selected. */
  contrastReviewed: boolean
  digest: boolean
  formats: readonly string[]
  frequency: string
  /** The second of the checkbox pair starts unchecked. */
  layoutReviewed: boolean
  notifications: boolean
  range: GalleryRange
  rating: number
  text: string
  volume: number
}

export const initialGallerySample: GallerySample = {
  contrastReviewed: true,
  digest: false,
  formats: ['bold'],
  frequency: 'week',
  layoutReviewed: false,
  notifications: true,
  range: 'week',
  rating: 4,
  text: '',
  volume: 60
}

const formatKey = (formats: readonly string[]): string =>
  [...formats].sort((first, second) => first.localeCompare(second)).join('\n')

export const isGallerySampleModified = (sample: GallerySample): boolean => {
  const { formats, ...values } = sample
  const { formats: initialFormats, ...initialValues } = initialGallerySample

  return (
    formatKey(formats) !== formatKey(initialFormats) ||
    (Object.keys(initialValues) as (keyof typeof initialValues)[]).some(key => values[key] !== initialValues[key])
  )
}
