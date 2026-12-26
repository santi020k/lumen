import type { ModuleBinding } from './v6-removals.js'

const reactModule = '@santi020k/lumen-react'
const elementsModule = '@santi020k/lumen-elements'

interface ComponentDeprecation {
  /** Granular modules that also export the component, beside each package's root entry. */
  modules?: readonly string[]
  name: string
  /** What to use instead, as a complete sentence. */
  replacement: string
  slug: string
}

/** Components deprecated in Lumen 7.1. They keep working for the rest of Lumen 7. */
const componentDeprecations: readonly ComponentDeprecation[] = [
  { name: 'Affix', replacement: 'Use position: sticky with an inset in your own CSS.', slug: 'affix' },
  {
    name: 'AnimatedPortrait',
    replacement: 'Compose Image with Badge for the facts around the portrait.',
    slug: 'animated-portrait'
  },
  {
    modules: [`${reactModule}/server`, `${elementsModule}/components/foundations`],
    name: 'Direction',
    replacement: 'Set the dir attribute on the element that needs it.',
    slug: 'direction'
  },
  { name: 'Marker', replacement: 'Use Badge with dot, or StatusDot beside plain text.', slug: 'marker' },
  { name: 'Note', replacement: 'Use Callout, which takes the same label in Astro and React.', slug: 'note' }
]

const stylesheetPackages = ['', '-astro', '-core', '-elements', '-react'].map(suffix => `@santi020k/lumen${suffix}`)
const tagEnds = new Set([' ', '/', '>', '\n', '\r', '\t'])

export interface DeprecatedComponentUse {
  component: string
  /** The import, stylesheet or element found in the source. */
  found: string
  replacement: string
}

const hasTag = (source: string, tag: string): boolean => {
  const opening = `<${tag}`
  let index = source.indexOf(opening)

  while (index >= 0) {
    const end = index + opening.length

    // `<lumen-note-card>` is somebody else's element.
    if (tagEnds.has(source.charAt(end))) return true

    index = source.indexOf(opening, end)
  }

  return false
}

const isDeprecatedBinding = (binding: ModuleBinding, { modules = [], name }: ComponentDeprecation): boolean => {
  const { imported, module } = binding

  if (
    module === `@santi020k/lumen-astro/components/${name}` ||
    module === `@santi020k/lumen-astro/components/${name}.astro`
  ) {
    return imported === 'default'
  }

  if (module === '@santi020k/lumen-astro') return imported === name
  if (!modules.includes(module) && ![reactModule, elementsModule, `${elementsModule}/define`].includes(module))
    return false

  return module.startsWith(elementsModule)
    ? imported === `Lumen${name}Element`
    : imported === name || imported === `${name}Props`
}

/** Finds imports, stylesheets and elements of the components that Lumen 7.1 deprecated. */
export const findDeprecatedComponentUses = (
  source: string,
  bindings: readonly ModuleBinding[]
): DeprecatedComponentUse[] =>
  componentDeprecations.flatMap(deprecation => {
    const { name, replacement, slug } = deprecation

    const found = [
      ...bindings
        .filter(binding => isDeprecatedBinding(binding, deprecation))
        .map(({ imported, module }) => (imported === 'default' ? module : `${imported} from ${module}`)),
      ...stylesheetPackages.map(path => `${path}/styles/components/${slug}.css`).filter(path => source.includes(path)),
      ...(hasTag(source, `lumen-${slug}`) ? [`lumen-${slug}`] : [])
    ]

    return found.map(use => ({ component: name, found: use, replacement }))
  })
