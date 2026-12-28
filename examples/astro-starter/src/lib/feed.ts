import { findStarterPage, getStarterPage, site, starterDetailHref, starterHref } from '../site'
import { getPublishedPosts } from './posts'
import { renderRssFeed } from './rss'

interface FeedOptions {
  /** Root-relative prefix of the starter, such as `import.meta.env.BASE_URL`. */
  basePath: string
  /** The configured Astro `site`, or the request origin when none is set. */
  origin: URL | string
}

/** The blog's RSS response. Set Astro's `site` so production feeds link to your domain. */
export const createStarterFeed = async ({ basePath, origin }: FeedOptions): Promise<Response> => {
  const absolute = (path: string) => new URL(starterHref(basePath, path), origin).href
  // The feed route only exists when the build has a blog; the fallback keeps direct callers working.
  const blog = getStarterPage('blog') ?? findStarterPage('blog')

  const posts = await getPublishedPosts()

  const body = renderRssFeed({
    title: `${site.name} blog`,
    description: blog.description,
    link: absolute(blog.path),
    feedUrl: absolute('rss.xml'),
    language: site.locale,
    items: posts.map(post => ({
      title: post.data.title,
      link: new URL(starterDetailHref(basePath, 'blog', post.id), origin).href,
      description: post.data.description,
      pubDate: post.data.pubDate,
      categories: post.data.tags
    }))
  })

  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
