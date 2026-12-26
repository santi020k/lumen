import { fileURLToPath } from 'node:url'

import sitemap from '@astrojs/sitemap'
import { santiSite } from '@santi020k/site/astro'
import { defineConfig } from 'astro/config'

import { lumenComponentStyles } from '../../examples/astro-starter/src/lib/lumen-styles'
import { lumenAstroComponentImports } from '../docs/src/lib/lumen-astro-imports'
import { dotsRoutes } from './src/lib/dots-routes'

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  site: process.env.PUBLIC_DOTS_URL ?? 'https://dots.santi020k.com',
  // Links in the shared examples keep the original Lumen documentation paths.
  redirects: {
    '/docs/components/dot-field': '/components/dot-field',
    '/docs/components/dot-wave': '/components/dot-wave',
    '/docs/components/dot-border': '/components/dot-border',
    '/docs/components/button': 'https://lumen.santi020k.com/docs/components/button',
    '/docs/components/input': 'https://lumen.santi020k.com/docs/components/input',
    '/docs/components/card': 'https://lumen.santi020k.com/docs/components/card'
  },
  trailingSlash: 'never',
  devToolbar: { enabled: false },
  integrations: [
    santiSite(),
    dotsRoutes(),
    {
      name: 'lumen-dots:shared-studio',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          for (const pattern of ['/studio/embed', '/dots/embed']) {
            injectRoute({ pattern, entrypoint: file('../docs/src/pages/dots/embed.astro') })
          }
          injectRoute({
            pattern: '/icon-catalogs/[hash].json',
            entrypoint: file('../docs/src/pages/icon-catalogs/[hash].json.ts')
          })
        }
      }
    },
    sitemap({ filter: page => !['/dots', '/dots/embed', '/studio/embed'].includes(new URL(page).pathname) })
  ],
  vite: {
    resolve: {
      dedupe: ['@santi020k/lumen-astro'],
      alias: [
        { find: /^@santi020k\/lumen-dots$/, replacement: file('../../packages/dots/src/index.ts') },
        { find: /^@santi020k\/lumen-core$/, replacement: file('../../packages/core/src/index.ts') },
        {
          find: /^@santi020k\/lumen-core\/(component-icons|icon-data|world-map-data)$/,
          replacement: file('../../packages/core/src/$1.generated.ts')
        },
        { find: /^@santi020k\/lumen-core\/([a-z0-9-]+)$/, replacement: file('../../packages/core/src/$1.ts') },
        { find: /^@santi020k\/lumen-icons-brand$/, replacement: file('../../packages/icons-brand/src/index.ts') }
      ]
    },
    plugins: [lumenComponentStyles(import.meta.url), lumenAstroComponentImports()]
  }
})
