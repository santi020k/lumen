import { fileURLToPath } from 'node:url'

import type { AstroIntegration } from 'astro'

import { componentExampleVariants } from '../data/component-example-variants'
import { componentDocs } from '../data/docs'
import { reactHookGuides } from '../data/react-hooks'
import { getComponentLab } from './component-lab'
import { type ExampleRoute, writeExampleRoutes } from './example-route-files'
import { toSlug } from './routes'

export { renderExampleRoute, writeExampleRoutes } from './example-route-files'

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
    examples: componentPageExamples(component),
    widgets: [
      ...(component.name === 'Button' ? ['ButtonMixer'] : []),
      ...(component.name === 'VoiceRecorder' ? ['VoiceRecorderDemo'] : []),
      ...(getComponentLab(component.name) ? ['ComponentLab'] : [])
    ]
  })),
  ...reactHookGuides.map(hook => ({
    pattern: `/docs/frameworks/react/hooks/${hook.slug}`,
    page: 'components/ReactHookDocPage.astro',
    props: { slug: hook.slug },
    examples: [hook.componentName]
  }))
]

// The data that decides which routes exist and which examples each imports.
const routeData = ['lib/component-lab.ts', 'data/docs.ts', 'data/component-example-variants.ts', 'data/react-hooks.ts']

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
