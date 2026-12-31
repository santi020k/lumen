// Lumen 7.1 deprecations, mirrored from `lumen doctor` (packages/lumen/src/component-deprecations.ts and
// particles-deprecation.ts). `scripts/generate-lumen-linters.mjs` renders the Biome plugin from this list, so
// update both linters by editing this file and running `node scripts/generate-lumen-linters.mjs`.

export const scope = '@santi020k/'
export const astroModule = '@santi020k/lumen-astro'
export const elementsModule = '@santi020k/lumen-elements'
export const reactModule = '@santi020k/lumen-react'

/** Packages that ship `styles/components/<slug>.css`. */
export const stylesheetPackages = [
  '@santi020k/lumen',
  astroModule,
  '@santi020k/lumen-core',
  elementsModule,
  reactModule
]

/**
 * @typedef {object} ComponentDeprecation
 * @property {string} name Component name, as Astro and React export it.
 * @property {readonly string[]} [modules] Granular modules that also export it, beside each package's root entry.
 * @property {string} replacement What to use instead, as a complete sentence.
 * @property {string} slug Kebab-case name of its stylesheet.
 * @property {string} [stylesheetReplacement] Stylesheet in the same folder that replaces the deprecated one.
 */

/** @type {readonly ComponentDeprecation[]} */
export const componentDeprecations = [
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
  { name: 'Note', replacement: 'Use Callout, which takes the same label in Astro and React.', slug: 'note' },
  {
    modules: [`${reactModule}/server`],
    name: 'Particles',
    replacement:
      'Use DotField (LumenDotFieldElement in Elements). It keeps the density values; add backdrop instead of classes that position the field behind a section.',
    slug: 'particles',
    stylesheetReplacement: 'dot-field.css'
  }
]

export const deprecationNotice = 'is deprecated since Lumen 7.1 and keeps working for the rest of Lumen 7.'

/** Modules whose named exports include each deprecated component, in a stable order. */
export const namedExportModules = ({ modules = [] }) => [
  astroModule,
  reactModule,
  elementsModule,
  `${elementsModule}/define`,
  ...modules
]

/** Names under which `module` exports the component, or an empty list when it doesn't export it. */
export const deprecatedExportNames = ({ modules = [], name }, module) => {
  if (module === astroModule) return [name]

  if (
    module !== reactModule &&
    module !== elementsModule &&
    module !== `${elementsModule}/define` &&
    !modules.includes(module)
  )
    return []

  return module.startsWith(elementsModule) ? [`Lumen${name}Element`] : [name, `${name}Props`]
}

/** Direct Astro modules whose default export is the component. */
export const directAstroModules = ({ name }) => [
  `${astroModule}/components/${name}`,
  `${astroModule}/components/${name}.astro`
]

/** Deprecated stylesheets of the component, one per package that ships them. */
export const deprecatedStylesheets = ({ slug }) =>
  stylesheetPackages.map(packageName => `${packageName}/styles/components/${slug}.css`)
