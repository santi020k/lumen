/** One family in the starter's theme picker. */
export interface StarterTheme {
  /** Saved preference and picker option value. */
  value: string
  label: string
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
  { value: 'lumen', label: 'Lumen', root: 'lumen', preset: null },
  { value: 'classic', label: 'Lumen Classic', root: 'lumen', preset: 'classic' },
  { value: 'santi020k', label: 'Santi020k', root: 'santi020k', preset: null },
  { value: 'santi020k-mono', label: 'Santi020k Mono', root: 'santi020k-mono', preset: null },
  { value: 'paper', label: 'Paper', root: 'lumen', preset: 'paper' },
  { value: 'luminous', label: 'Luminous', root: 'lumen', preset: 'luminous' },
  { value: 'voltage', label: 'Voltage', root: 'lumen', preset: 'voltage' },
  { value: 'studio', label: 'Studio', root: 'lumen', preset: 'studio' },
  { value: 'aura', label: 'Aura', root: 'lumen', preset: 'aura' },
  { value: 'signal', label: 'Signal', root: 'lumen', preset: 'signal' },
  { value: 'glass', label: 'Glass', root: 'lumen', preset: 'glass' },
  // Harbor stays last: it is the editable community example in `src/styles/harbor.css`.
  { value: 'harbor', label: 'Harbor', root: 'lumen', preset: 'example-harbor' }
] as const satisfies readonly StarterTheme[]

export const defaultStarterTheme = starterThemes[0]

export const findStarterTheme = (value: string | null | undefined): StarterTheme | undefined =>
  starterThemes.find(theme => theme.value === value)
