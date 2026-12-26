import { createRequire } from 'node:module'

import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

import { lumenComponentStyles } from './src/lib/lumen-styles.ts'

// The standalone lockfile still supports Lumen 7.0. Reuse the existing foundation import
// when the adapter has no Dots stylesheet so Vite never resolves a missing package export.
const adapter = createRequire(import.meta.url)('@santi020k/lumen-astro/package.json')
const hasDots = Object.hasOwn(adapter.exports, './styles/themes/dots.css')

export default defineConfig({
  vite: {
    plugins: [lumenComponentStyles(import.meta.url)],
    define: { __LUMEN_STARTER_DOTS__: JSON.stringify(hasDots) },
    resolve: {
      alias: hasDots
        ? {}
        : { '@santi020k/lumen-astro/styles/themes/dots.css': '@santi020k/lumen-astro/styles/foundation.css' }
    }
  },
  // Set your production URL to emit canonical links, a sitemap, and absolute feed links.
  // site: 'https://example.com',
  output: 'static',
  integrations: [sitemap()]
})
