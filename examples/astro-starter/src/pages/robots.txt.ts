import type { APIRoute } from 'astro'

import { starterHref } from '../site'

export const GET: APIRoute = ({ site }) => {
  const lines = ['User-agent: *', 'Allow: /']

  // The sitemap integration only writes a sitemap once Astro's `site` option is set.
  if (site) lines.push('', `Sitemap: ${new URL(starterHref(import.meta.env.BASE_URL, 'sitemap-index.xml'), site).href}`)

  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
