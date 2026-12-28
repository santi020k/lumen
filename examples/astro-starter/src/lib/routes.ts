import type { AstroIntegration } from 'astro'

import { getStarterRoutes, type StarterConfig, starterConfig } from '../site'

/**
 * Adds the routes of the templates this build includes, from `starterConfig` and `starterPages` in
 * `src/site.ts`. A template that is left out gets no page, so nothing can link to it by accident.
 */
export const starterRoutes = (config: StarterConfig = starterConfig): AstroIntegration => ({
  name: 'lumen-starter-routes',
  hooks: {
    'astro:config:setup': ({ config: astroConfig, injectRoute }) => {
      for (const route of getStarterRoutes(config)) {
        injectRoute({
          pattern: route.pattern,
          entrypoint: new URL(`src/routes/${route.entrypoint}`, astroConfig.root)
        })
      }
    }
  }
})
