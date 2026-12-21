import type { APIRoute } from 'astro'

import { componentItems } from '../data/search'

export const GET: APIRoute = () =>
  Response.json(
    componentItems.map(({ description, href, title }) => ({ description, href, title })),
    {
      headers: { 'Cache-Control': 'public, max-age=3600' }
    }
  )
