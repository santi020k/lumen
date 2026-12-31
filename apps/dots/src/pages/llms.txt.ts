import type { APIRoute } from 'astro'

import { renderDotsLlmsTxt } from '../lib/llms'

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Set the Astro site URL to generate absolute links in llms.txt.')

  return new Response(renderDotsLlmsTxt(site), {
    headers: { 'Cache-Control': 'public, max-age=3600', 'Content-Type': 'text/plain; charset=utf-8' }
  })
}
