import type { AstroIntegration } from 'astro'

import { isFeedEnabled, type ResolvedSiteConfig, templatePaths } from './site-config.ts'

/** Only register selected templates. User pages in src/pages always remain file-based. */
export const selectedRoutes = (config: ResolvedSiteConfig) => {
  const routes: { pattern: string; file: string }[] = []
  for (const id of config.templates) {
    if (id === 'landing') continue
    const pattern = `/${templatePaths[id]}`
    if (id === 'blog') {
      routes.push({ pattern, file: 'blog/index.astro' }, { pattern: '/blog/[slug]', file: 'blog/[slug].astro' })
    } else {
      routes.push({ pattern, file: `${id}.astro` })
    }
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
