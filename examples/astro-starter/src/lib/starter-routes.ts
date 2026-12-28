import type { AstroIntegration } from 'astro'

import { detailPath, isFeedEnabled, type ResolvedSiteConfig, type TemplateId, templatePath } from './site-config.ts'

export type StarterRouteKind = 'page' | 'detail' | 'redirect' | 'feed'

export interface StarterRoute {
  pattern: string
  /** Entry point in `src/routes/`. */
  file: string
  kind: StarterRouteKind
  /** Template that owns the route. The redirect and feed belong to no single template. */
  template?: TemplateId
  /** Where a redirect leads. */
  to?: string
}

const detailFiles = { blog: 'blog/[slug].astro', portfolio: 'project.astro', ecommerce: 'product.astro' } as const

/**
 * Routes of the selected templates, in navigation order. `starterRoutes` registers exactly these and
 * `setup.mjs` previews them, so the preview always matches the build. User pages in src/pages stay file-based.
 */
export const selectedRoutes = (config: ResolvedSiteConfig): StarterRoute[] => {
  const routes: StarterRoute[] = []

  for (const id of config.templates) {
    routes.push({
      pattern: `/${templatePath(config, id)}`,
      file: id === 'blog' ? 'blog/index.astro' : `${id}.astro`,
      kind: 'page',
      template: id
    })

    if (id === 'blog' || id === 'portfolio' || id === 'ecommerce') {
      routes.push({ pattern: `/${detailPath(config, id)}/[slug]`, file: detailFiles[id], kind: 'detail', template: id })
    }
  }

  // A single template owns `/`; with the landing page selected, it is `/`.
  if (config.templates.length > 1 && !config.templates.includes('landing')) {
    routes.push({ pattern: '/', file: 'home.astro', kind: 'redirect', to: `/${templatePath(config, config.home)}` })
  }

  if (isFeedEnabled(config)) routes.push({ pattern: '/rss.xml', file: 'rss.xml.ts', kind: 'feed' })

  return routes
}

export const starterRoutes = (config: ResolvedSiteConfig): AstroIntegration => ({
  name: 'lumen-starter-routes',
  hooks: {
    'astro:config:setup': ({ config: astro, injectRoute }) => {
      for (const { pattern, file } of selectedRoutes(config)) {
        injectRoute({ pattern, entrypoint: new URL(`routes/${file}`, astro.srcDir) })
      }
    }
  }
})
