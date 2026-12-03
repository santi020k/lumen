import type { APIRoute } from 'astro'

import { createStarterFeed } from '../lib/feed'

export const GET: APIRoute = ({ site, url }) =>
  createStarterFeed({ basePath: import.meta.env.BASE_URL, origin: site ?? url.origin })
