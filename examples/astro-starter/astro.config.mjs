import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

import { basePath, publicOrigin } from './env.mjs'
import { lumenComponentStyles } from './src/lib/lumen-styles.ts'
import { siteSettings } from './src/lib/site-settings.ts'
import { starterRoutes } from './src/lib/starter-routes.ts'

export default defineConfig({
  vite: {
    // Keep the renderer and its native image dependencies together under pnpm.
    ssr: { external: ['@santi020k/og'] },
    plugins: [lumenComponentStyles(import.meta.url)]
  },
  // Set your production URL to emit canonical links, a sitemap, and absolute feed links.
  site: publicOrigin || siteSettings.url,
  base: basePath,
  output: 'static',
  integrations: [starterRoutes(siteSettings), sitemap()]
})
