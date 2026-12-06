import type { AstroComponentFactory } from 'astro/runtime/server/index.js'

// Sources are plain strings, so importing every one adds no stylesheet to the pages that read them. Live
// examples are different: Astro gives a page the CSS of every component its module graph reaches, so each
// page imports only the examples it renders (see example-routes.ts).
const rawModules = import.meta.glob<string>('../examples/*.astro', {
  eager: true,
  import: 'default',
  query: '?raw'
})

const glassRawModules = import.meta.glob<string>('../examples/glass/*.astro', {
  eager: true,
  import: 'default',
  query: '?raw'
})

const nameFromPath = (path: string) => path.split('/').pop()?.replace('.astro', '') ?? path

const toEntries = <Value>(modules: Record<string, Value>) =>
  Object.fromEntries(Object.entries(modules).map(([path, module]) => [nameFromPath(path), module]))

const exampleSources = toEntries(rawModules)

const glassExampleSources = toEntries(glassRawModules)

/** Live examples a page imports itself, keyed by their path in src/examples without `.astro`. */
export type LiveExamples = Readonly<Record<string, AstroComponentFactory>>

export const getExampleSource = (name: string) => {
  const source = exampleSources[name]

  if (source === undefined) throw new Error(`Missing example source for "${name}"`)

  return source
}

const getGlassExampleSource = (name: string) => {
  const source = glassExampleSources[name]

  if (source === undefined) throw new Error(`Missing glass example source for "${name}"`)

  return source
}

const getLiveExample = (examples: LiveExamples, key: string) => {
  const component = examples[key]

  if (!component) throw new Error(`The page doesn't import the live example "${key}"`)

  return component
}

/** Pair the live examples a page imported with their sources. */
export const createExampleLookup = (examples: LiveExamples) => ({
  getExample: (name: string) => ({ component: getLiveExample(examples, name), source: getExampleSource(name) }),
  getGlassExample: (name: string) => ({
    component: getLiveExample(examples, `glass/${name}`),
    source: getGlassExampleSource(name)
  })
})
