import type { CatalogName } from './library-catalog.js'

// Lumen 7.1 deprecated these web components. They keep working for the rest of Lumen 7, and
// `lumen doctor` lists their remaining uses. Each replacement is a validated constant, never design data.
export const deprecatedComponents = {
  Particles: 'Use DotField in new work: density takes the same values, and backdrop places it behind a section.',
  AnimatedPortrait: 'Use Image with Badge in new work.',
  Affix: 'Use position: sticky in new work.',
  Direction: 'Use the dir attribute in new work.',
  Marker: 'Use Badge with dot, or StatusDot, in new work.',
  Note: 'Use Callout in new work; its label names the aside the way Note does.'
} as const satisfies Partial<Record<CatalogName, string>>

export type DeprecatedComponent = keyof typeof deprecatedComponents

const isDeprecatedComponent = (name: string): name is DeprecatedComponent => Object.hasOwn(deprecatedComponents, name)

// Reads the major and minor from a validated target version, so a later Lumen 7 minor needs no change
// here. The next major removes these components, so its targets need their own guidance.
const deprecatesIn = (version: string) => {
  const [major = 0, minor = 0] = version.split('.', 2).map(Number)

  return major === 7 && minor >= 1
}

/** The review message for a deprecated component on a target that deprecates it, or null. */
export const deprecationMessage = (name: string, version: string) => {
  if (!isDeprecatedComponent(name) || !deprecatesIn(version)) return null

  return `${name} is deprecated since Lumen 7.1 and keeps working for the rest of Lumen 7. ${deprecatedComponents[name]} Run lumen doctor to list the remaining uses.`
}
