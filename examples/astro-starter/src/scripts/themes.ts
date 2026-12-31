/** One family in the starter's theme picker. */
export interface StarterTheme {
  /** Saved preference and picker option value. */
  value: string
  label: string
  description: string
  /** Prefix of the `data-theme` value. The santi020k families select their palette here. */
  root: 'lumen' | 'santi020k' | 'santi020k-mono'
  /** `data-lumen-preset` value, or `null` when `data-theme` alone selects the family. */
  preset: string | null
}

/**
 * The single list of theme families. `layouts/StarterLayout.astro` renders the picker from it, applies
 * the saved choice before paint and imports each preset's stylesheet; `theme.ts` applies later changes.
 */
export const starterThemes = [
  { value: 'lumen', label: 'Lumen', description: 'Balanced and versatile', root: 'lumen', preset: null },
  {
    value: 'classic',
    label: 'Lumen Classic',
    description: 'The original Lumen look',
    root: 'lumen',
    preset: 'classic'
  },
  { value: 'santi020k', label: 'Santi020k', description: 'Expressive violet accents', root: 'santi020k', preset: null },
  {
    value: 'santi020k-mono',
    label: 'Santi020k Mono',
    description: 'A monospaced signature',
    root: 'santi020k-mono',
    preset: null
  },
  { value: 'paper', label: 'Paper', description: 'Warm and editorial', root: 'lumen', preset: 'paper' },
  { value: 'luminous', label: 'Luminous', description: 'Soft and spacious', root: 'lumen', preset: 'luminous' },
  { value: 'voltage', label: 'Voltage', description: 'Bold and high energy', root: 'lumen', preset: 'voltage' },
  { value: 'studio', label: 'Studio', description: 'Quiet, compact pro tools', root: 'lumen', preset: 'studio' },
  { value: 'aura', label: 'Aura', description: 'Glowing and atmospheric', root: 'lumen', preset: 'aura' },
  { value: 'dots', label: 'Dots', description: 'Halftone edges in Lumen colors', root: 'lumen', preset: 'dots' },
  { value: 'signal', label: 'Signal', description: 'Crisp and purposeful', root: 'lumen', preset: 'signal' },
  {
    value: 'glass',
    label: 'Glass',
    description: 'Translucent layered surfaces',
    root: 'lumen',
    preset: 'glass'
  },
  // Harbor stays last: it is the editable community example in `src/styles/harbor.css`.
  {
    value: 'harbor',
    label: 'Harbor',
    description: 'Coastal colors and serif headings',
    root: 'lumen',
    preset: 'example-harbor'
  }
] as const satisfies readonly StarterTheme[]

/** Keep the family and mode independent so a preset never overrides the system color scheme. */
export const starterModeKey = 'lumen-starter-mode'
export const starterFamilyKey = 'lumen-starter-family'

export const findStarterTheme = (value: string | null | undefined): StarterTheme | undefined =>
  starterThemes.find(theme => theme.value === value)

/** Families the landing gallery shows before the reader expands it: one row on wide screens, three on phones. */
export const starterThemeGalleryPreviewCount = 6

/**
 * The family values a collapsed gallery shows. It keeps `count` cards: the first ones in order, with the chosen
 * family taking the last place when it would otherwise be hidden, so the selection is always visible.
 */
export const collapsedThemeGalleryValues = (
  values: readonly string[],
  chosen: string | null | undefined,
  count: number = starterThemeGalleryPreviewCount
): string[] => {
  const limit = Math.max(0, Math.floor(count))
  const shown = values.slice(0, limit)

  const selected = values.find(value => value === chosen)

  if (limit === 0 || selected === undefined || shown.includes(selected)) return shown

  return [...shown.slice(0, limit - 1), selected]
}

/** Browser fallback when the layout has no family set. */
export const defaultStarterTheme = findStarterTheme('harbor') ?? starterThemes[0]
