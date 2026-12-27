import { fileURLToPath } from 'node:url'

import type { AstroIntegration } from 'astro'

import { componentExampleVariants } from '../../../docs/src/data/component-example-variants'
import { type ExampleRoute, writeExampleRoutes } from '../../../docs/src/lib/example-route-files'
import { dotsCatalog } from './dots-catalog'

/** The page component every generated component route renders. */
export const dotsComponentPage = 'components/ComponentGuide.astro'

/** The main example first, then the variants Lumen's own component page shows, in the same order. */
export const dotsPageExamples = (name: string): string[] => [
  name,
  ...(componentExampleVariants[name] ?? []).map(variant => variant.example)
]

export const dotsComponentRoutes = (): ExampleRoute[] =>
  dotsCatalog.map(entry => ({
    pattern: entry.dotsPath,
    page: dotsComponentPage,
    props: { name: entry.name },
    examples: dotsPageExamples(entry.name)
  }))

// Lumen's docs app owns the canonical examples. The Dots site renders them as they are.
const examplesDirectory = '../docs/src/examples/'

// The data that decides which routes exist and which examples each imports, relative to the Dots app.
const routeData = ['../../registry/lumen.registry.json', '../docs/src/data/component-example-variants.ts']

/**
 * Add a page at `/docs/components/<slug>` for every Dot component.
 *
 * Astro gives a route the CSS of every component its module graph reaches, and a dynamic route is one
 * module for all of its pages. One generated route per page keeps each page to the examples it shows.
 */
export const dotsRoutes = (): AstroIntegration => ({
  name: 'lumen-dots:component-routes',
  hooks: {
    'astro:config:setup': async ({ addWatchFile, config, injectRoute }) => {
      const routes = await writeExampleRoutes(
        dotsComponentRoutes(),
        fileURLToPath(new URL('.astro/dots-routes/', config.root)),
        fileURLToPath(config.srcDir),
        fileURLToPath(new URL(examplesDirectory, config.root))
      )

      for (const route of routes) injectRoute(route)

      // The dev server restarts when this data changes, so new components and variants get routes.
      for (const file of routeData) addWatchFile(new URL(file, config.root))
    }
  }
})
