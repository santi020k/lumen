import { fileURLToPath } from 'node:url'

import { defineConfig, passthroughImageService } from 'astro/config'

export default defineConfig({
  base: '/templates',
  image: {
    service: passthroughImageService()
  },
  output: 'static',
  site: 'https://lumen.santi020k.com',
  vite: {
    resolve: {
      alias: [
        {
          find: /^@santi020k\/lumen-core$/,
          replacement: fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url))
        }
      ]
    }
  }
})
