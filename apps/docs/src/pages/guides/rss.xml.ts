import type { APIRoute } from 'astro'

import { publishedGuides } from '../../data/guides'
import { renderRssFeed, rssResponse } from '../../lib/rss'

export const GET: APIRoute = ({ site }) => {
  const baseUrl = site ?? new URL('https://lumen.santi020k.com')

  return rssResponse(
    renderRssFeed({
      description: 'Practical guides for building accessible web and native product interfaces with Lumen UI.',
      items: publishedGuides.map(guide => ({
        author: guide.author,
        description: guide.description,
        // Preserve published feed identities so a canonical link correction does not create new items.
        guid: new URL(`${guide.href}/`, baseUrl).toString(),
        link: new URL(guide.href, baseUrl).toString(),
        publishedAt: guide.publishedAt,
        title: guide.title
      })),
      link: new URL('/guides', baseUrl).toString(),
      title: 'Lumen UI Guides'
    })
  )
}
