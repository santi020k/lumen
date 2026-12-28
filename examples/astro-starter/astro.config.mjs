import process from 'node:process'

import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

import { lumenComponentStyles } from './src/lib/lumen-styles.ts'
import { starterRoutes } from './src/lib/routes.ts'

export default defineConfig({
  vite: {
    // Keep the renderer and its native image dependencies together under pnpm.
    ssr: { external: ['@santi020k/og'] },
    plugins: [lumenComponentStyles(import.meta.url)]
  },
  // Set your production URL to emit canonical links, a sitemap, and absolute feed links.
  site: process.env.PUBLIC_SITE_URL || undefined,
  output: 'static',
  // Template routes come from `starterConfig` and `starterPages` in `src/site.ts`.
  integrations: [starterRoutes(), sitemap()]
})
