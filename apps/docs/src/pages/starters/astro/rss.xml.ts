import type { APIRoute } from 'astro'

import { createStarterFeed } from '../../../../../../examples/astro-starter/src/lib/feed'

export const GET: APIRoute = ({ site, url }) =>
  createStarterFeed({ basePath: '/starters/astro', origin: site ?? url.origin })
