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
 * The single list of theme families. `Starter.astro` renders the picker from it and applies the saved
 * choice before paint; `theme.ts` applies later changes. Import each preset's stylesheet in `Starter.astro`.
 */
export const starterThemes = [
  { value: 'lumen', label: 'Lumen', root: 'lumen', preset: null },
  { value: 'classic', label: 'Lumen Classic', root: 'lumen', preset: 'classic' },
  { value: 'santi020k', label: 'Santi020k', root: 'santi020k', preset: null },
  { value: 'santi020k-mono', label: 'Santi020k Mono', root: 'santi020k-mono', preset: null },
  { value: 'studio', label: 'Studio', root: 'lumen', preset: 'studio' },
  { value: 'paper', label: 'Paper', root: 'lumen', preset: 'paper' },
  { value: 'field', label: 'Field', root: 'lumen', preset: 'field' },
  { value: 'clay', label: 'Clay', root: 'lumen', preset: 'clay' },
  { value: 'luminous', label: 'Luminous', root: 'lumen', preset: 'luminous' },
  { value: 'voltage', label: 'Voltage', root: 'lumen', preset: 'voltage' },
  { value: 'signal', label: 'Signal', root: 'lumen', preset: 'signal' },
  { value: 'kinjar', label: 'KinJar', root: 'lumen', preset: 'kinjar' },
  { value: 'glass', label: 'Glass', root: 'lumen', preset: 'glass' },
  // Harbor stays last: it is the editable community example in `src/styles/harbor.css`.
  { value: 'harbor', label: 'Harbor', root: 'lumen', preset: 'example-harbor' }
] as const satisfies readonly StarterTheme[]

export const defaultStarterTheme = starterThemes[0]

export const findStarterTheme = (value: string | null | undefined): StarterTheme | undefined =>
  starterThemes.find(theme => theme.value === value)
