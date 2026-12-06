import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { AstroIntegration } from 'astro'

import { componentExampleVariants } from '../data/component-example-variants'
import { componentDocs } from '../data/docs'
import { reactHookGuides } from '../data/react-hooks'
import { toSlug } from './routes'

interface ExampleRoute {
  /** The page's URL path. */
  pattern: string
  /** The page component, relative to src. */
  page: string
  /** String props for the page component. */
  props: Readonly<Record<string, string>>
  /** The live examples the page renders, relative to src/examples and without `.astro`. */
  examples: readonly string[]
}

/** Every live example a component page renders. */
export const componentPageExamples = (component: { name: string; glass?: boolean }): string[] => [
  component.name,
  ...(component.name === 'WorldMap' ? ['WorldMapSolid'] : []),
  ...(componentExampleVariants[component.name] ?? []).map(variant => variant.example),
  ...(component.glass ? [`glass/${component.name}`] : [])
]

export const exampleRoutes = (): ExampleRoute[] => [
  ...componentDocs.map(component => ({
    pattern: `/docs/components/${toSlug(component.name)}`,
    page: 'components/ComponentDocPage.astro',
    props: { name: component.name },
    examples: componentPageExamples(component)
  })),
  ...reactHookGuides.map(hook => ({
    pattern: `/docs/frameworks/react/hooks/${hook.slug}`,
    page: 'components/ReactHookDocPage.astro',
    props: { slug: hook.slug },
    examples: [hook.componentName]
  }))
]

const propName = /^[a-z][A-Za-z]*$/u

const importPath = (directory: string, file: string) => {
  const relative = path.relative(directory, file).split(path.sep).join('/')

  return JSON.stringify(relative.startsWith('.') ? relative : `./${relative}`)
}

/** Write the Astro source of a route that imports its page component and only its own examples. */
export const renderExampleRoute = (route: ExampleRoute, routeFile: string, sourceRoot: string): string => {
  const directory = path.dirname(routeFile)
  const props = Object.entries(route.props).map(([name, value]) => {
    if (!propName.test(name)) throw new Error(`Invalid example route prop "${name}"`)

    return ` ${name}={${JSON.stringify(value)}}`
  })

  return [
    '---',
    `import Page from ${importPath(directory, path.join(sourceRoot, route.page))}`,
    ...route.examples.map(
      (example, index) =>
        `import Example${index} from ${importPath(directory, path.join(sourceRoot, 'examples', `${example}.astro`))}`
    ),
    '',
    'const examples = {',
    route.examples.map((example, index) => `  ${JSON.stringify(example)}: Example${index}`).join(',\n'),
    '}',
    '---',
    `<Page${props.join('')} examples={examples} />`,
    ''
  ].join('\n')
}

// Another Astro process may read the routes while this one writes them, so a route is replaced whole.
const writeIfChanged = async (file: string, content: string) => {
  const current = await readFile(file, 'utf8').catch(() => undefined)

  if (current === content) return

  await mkdir(path.dirname(file), { recursive: true })

  const temporary = `${file}.${process.pid}.tmp`

  await writeFile(temporary, content)

  await rename(temporary, file)
}

const removeStaleRoutes = async (directory: string, keep: ReadonlySet<string>) => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true }).catch(() => [])

  await Promise.all(
    entries
      .map(entry => path.join(entry.parentPath, entry.name))
      .filter(file => file.endsWith('.astro') && !keep.has(file))
      .map(file => rm(file, { force: true }))
  )
}

/** Write each route under `outputRoot`, remove routes that no longer exist, and return the entrypoints. */
export const writeExampleRoutes = async (
  routes: readonly ExampleRoute[],
  outputRoot: string,
  sourceRoot: string
): Promise<{ pattern: string; entrypoint: string }[]> => {
  const files = routes.map(route => ({ route, entrypoint: path.join(outputRoot, `${route.pattern.slice(1)}.astro`) }))

  await removeStaleRoutes(outputRoot, new Set(files.map(({ entrypoint }) => entrypoint)))

  for (const { entrypoint, route } of files)
    await writeIfChanged(entrypoint, renderExampleRoute(route, entrypoint, sourceRoot))

  return files.map(({ entrypoint, route }) => ({ pattern: route.pattern, entrypoint }))
}

// The data that decides which routes exist and which examples each imports.
const routeData = ['data/docs.ts', 'data/component-example-variants.ts', 'data/react-hooks.ts']

/**
 * Astro gives a route the CSS of every component its module graph reaches, and a dynamic route is one
 * module for all of its pages. A `[slug]` route that renders any of the examples therefore loads the CSS of
 * all of them on every page. One generated route per page keeps each page to the examples it shows.
 */
export const exampleRoutesIntegration = (): AstroIntegration => ({
  name: 'lumen-docs:example-routes',
  hooks: {
    'astro:config:setup': async ({ addWatchFile, config, injectRoute }) => {
      const routes = await writeExampleRoutes(
        exampleRoutes(),
        fileURLToPath(new URL('.astro/example-routes/', config.root)),
        fileURLToPath(config.srcDir)
      )

      for (const route of routes) injectRoute(route)

      // The dev server restarts when this data changes, so new pages and examples get routes.
      for (const file of routeData) addWatchFile(new URL(file, config.srcDir))
    }
  }
})
