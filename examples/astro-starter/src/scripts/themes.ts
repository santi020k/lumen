// The docs use the workspace adapter. Standalone builds check the installed adapter in astro.config.mjs.
declare const __LUMEN_STARTER_DOTS__: boolean
const hasDots = typeof __LUMEN_STARTER_DOTS__ === 'undefined' || __LUMEN_STARTER_DOTS__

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
  ...(hasDots
    ? [
        {
          value: 'dots',
          label: 'Dots',
          description: 'Halftone edges and orange accents',
          root: 'lumen',
          preset: 'dots'
        } as const
      ]
    : []),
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

/** Change this name to set the site's first visit and no-script appearance. */
export const defaultStarterTheme = findStarterTheme('harbor') ?? starterThemes[0]
