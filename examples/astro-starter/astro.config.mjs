import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

export default defineConfig({
  // Set your production URL to emit canonical links, a sitemap, and absolute feed links.
  // site: 'https://example.com',
  output: 'static',
  integrations: [sitemap()]
})
