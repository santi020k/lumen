import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

import { lumenComponentStyles } from './src/lib/lumen-styles.ts'

export default defineConfig({
  vite: {
    plugins: [lumenComponentStyles(import.meta.url)]
  },
  // Set your production URL to emit canonical links, a sitemap, and absolute feed links.
  // site: 'https://example.com',
  output: 'static',
  integrations: [sitemap()]
})
