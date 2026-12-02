import type { APIRoute } from 'astro'

import { blogIndexHref, getBlogPostHref, publishedBlogPosts } from '../../data/blog'
import { renderRssFeed, rssResponse } from '../../lib/rss'

// The feed lists published posts only, even on the development server, so drafts never reach a reader.
export const GET: APIRoute = ({ site }) => {
  const baseUrl = site ?? new URL('https://lumen.santi020k.com')

  return rssResponse(
    renderRssFeed({
      description:
        'Notes on UI design, accessibility, design tokens, and components for web and native apps from Lumen UI.',
      items: publishedBlogPosts.map(post => {
        const link = new URL(getBlogPostHref(post), baseUrl).toString()

        return {
          author: post.author,
          description: post.description,
          guid: link,
          link,
          publishedAt: post.publishedAt,
          title: post.title
        }
      }),
      link: new URL(blogIndexHref, baseUrl).toString(),
      title: 'Lumen UI Blog'
    })
  )
}
