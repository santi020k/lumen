import type { AstroIntegration } from 'astro'

import { detailPath, isFeedEnabled, type ResolvedSiteConfig, templatePath } from './site-config.ts'

/** Only register selected templates. User pages in src/pages always remain file-based. */
export const selectedRoutes = (config: ResolvedSiteConfig) => {
  const routes: { pattern: string; file: string }[] = []
  for (const id of config.templates) {
    const pattern = `/${templatePath(config, id)}`
    routes.push({ pattern, file: id === 'blog' ? 'blog/index.astro' : `${id}.astro` })
    if (id === 'blog' || id === 'portfolio' || id === 'ecommerce') {
      const file = { blog: 'blog/[slug].astro', portfolio: 'project.astro', ecommerce: 'product.astro' }[id]
      routes.push({ pattern: `/${detailPath(config, id)}/[slug]`, file })
    }
  }
  if (config.templates.length > 1 && !config.templates.includes('landing')) {
    routes.push({ pattern: '/', file: 'home.astro' })
  }
  if (isFeedEnabled(config)) routes.push({ pattern: '/rss.xml', file: 'rss.xml.ts' })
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
