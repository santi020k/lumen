import { fileURLToPath } from 'node:url'

import { satteri } from '@astrojs/markdown-satteri'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

import { exampleRoutesIntegration } from './src/lib/example-routes'
import { lumenAstroComponentImports } from './src/lib/lumen-astro-imports'
import { cachedLumenThemes } from './src/lib/lumen-shiki-themes'
import { heroDocumentTitles, repositoryMarkdownLinks } from './src/lib/repository-markdown'
import { isIndexablePath } from './src/lib/seo'

export default defineConfig({
  // CI measures application layout without the development toolbar's overlay.
  devToolbar: { enabled: !process.env.CI },
  markdown: {
    processor: satteri({ mdastPlugins: [repositoryMarkdownLinks, heroDocumentTitles] }),
    shikiConfig: { theme: cachedLumenThemes.dark }
  },
  integrations: [
    exampleRoutesIntegration(),
    sitemap({
      filter: page => isIndexablePath(new URL(page).pathname)
    })
  ],
  ...(process.env.LUMEN_DOCS_OUT_DIR ? { outDir: process.env.LUMEN_DOCS_OUT_DIR } : {}),
  site: process.env.PUBLIC_SITE_URL ?? 'https://lumen.santi020k.com',
  trailingSlash: 'never',
  vite: {
    build: { assetsInlineLimit: 8192 },
    resolve: {
      dedupe: ['@santi020k/lumen-astro'],
      alias: [
        {
          find: /^@santi020k\/lumen-core$/,
          replacement: fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url))
        }
      ]
    },
    plugins: [tailwindcss(), lumenAstroComponentImports()]
  }
})
