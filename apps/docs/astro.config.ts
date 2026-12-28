import { fileURLToPath } from 'node:url'

import sitemap from '@astrojs/sitemap'
import { santiSite } from '@santi020k/site/astro'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

import { lumenComponentStyles } from '../../examples/astro-starter/src/lib/lumen-styles'
import { exampleRoutesIntegration } from './src/lib/example-routes'
import { lumenAstroComponentImports } from './src/lib/lumen-astro-imports'
import { cachedLumenThemes } from './src/lib/lumen-shiki-themes'
import { repositoryMarkdown } from './src/lib/repository-markdown'
import { isIndexablePath } from './src/lib/seo'

// Matches src/lib/dots-site.ts, which validates the value and turns /dots into a forwarder.
const dotsMoved = Boolean(process.env.PUBLIC_DOTS_URL?.trim())

export default defineConfig({
  // CI measures application layout without the development toolbar's overlay.
  devToolbar: { enabled: !process.env.CI },
  markdown: {
    processor: repositoryMarkdown,
    shikiConfig: { theme: cachedLumenThemes.dark }
  },
  integrations: [
    santiSite(),
    exampleRoutesIntegration(),
    sitemap({
      filter: page => isIndexablePath(new URL(page).pathname, { dotsMoved })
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
          find: '@santi020k/lumen-react/form-controls',
          replacement: fileURLToPath(new URL('../../packages/react/src/form-controls.tsx', import.meta.url))
        },
        {
          find: '@santi020k/lumen-react/summary-charts',
          replacement: fileURLToPath(new URL('../../packages/react/src/summary-charts.ts', import.meta.url))
        },
        {
          find: '@santi020k/lumen-elements/summary-charts',
          replacement: fileURLToPath(new URL('../../packages/elements/src/summary-charts.ts', import.meta.url))
        },
        {
          find: '@santi020k/lumen-core/summary-charts',
          replacement: fileURLToPath(new URL('../../packages/core/src/summary-charts.ts', import.meta.url))
        },
        // Brand registration and server rendering must share the same icon pack map.
        {
          find: /^@santi020k\/lumen-core\/icons$/,
          replacement: fileURLToPath(new URL('../../packages/core/src/icons.ts', import.meta.url))
        },
        {
          find: /^@santi020k\/lumen-core$/,
          replacement: fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url))
        }
      ]
    },
    plugins: [lumenComponentStyles(import.meta.url), tailwindcss(), lumenAstroComponentImports()]
  }
})
