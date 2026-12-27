import { renderRobotsTxt } from '@santi020k/site/astro'
import type { APIRoute } from 'astro'

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Set the Astro site URL to generate the sitemap link in robots.txt.')

  return new Response(renderRobotsTxt(site.href), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
