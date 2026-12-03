import { siteThemeFamilies } from './site-themes'

/**
 * Lumen 6 appearances that a web container can apply with `data-lumen-preset`.
 * The santi020k families only exist as root themes and Harbor is a community example,
 * so the playgrounds leave them out.
 */
const scopedFamilyIds = new Set(['lumen', 'classic', 'glass', 'paper', 'luminous', 'voltage', 'signal'])

export const playgroundAppearances = siteThemeFamilies
  .filter(family => scopedFamilyIds.has(family.value))
  .map(family => ({
    colors: family.colors,
    description: family.description,
    label: family.label === 'Lumen Classic' ? 'Classic' : family.label,
    preset: family.preset ?? 'default',
    value: family.value
  }))

export type PlaygroundAppearance = (typeof playgroundAppearances)[number]
