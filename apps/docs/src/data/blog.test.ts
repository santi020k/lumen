import { existsSync, readdirSync, readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import {
  type BlogPostMetadata,
  blogPosts,
  formatBlogDate,
  getAdjacentBlogPosts,
  getBlogPost,
  getBlogPostHref,
  getBlogTopicCounts,
  getRelatedBlogPosts,
  getVisibleBlogPosts,
  publishedBlogPosts
} from './blog'
import { docsSearchIndex } from './search'

const bodyDirectory = new URL('../blog/', import.meta.url)
const coverDirectory = new URL('../assets/blog/', import.meta.url)
const readBody = (slug: string): string => readFileSync(new URL(`${slug}.md`, bodyDirectory), 'utf8')
const today = new Date().toISOString().slice(0, 10)

/** Markdown lines outside fenced code, so a shell comment is never read as a heading. */
const proseLines = (body: string): string[] => {
  const lines: string[] = []
  let fenced = false

  for (const line of body.split('\n')) {
    if (line.startsWith('```')) fenced = !fenced
    else if (!fenced) lines.push(line)
  }

  return lines
}

describe('blog publishing metadata', () => {
  it('keeps every post uniquely addressed and fully described', () => {
    expect(new Set(blogPosts.map(post => post.slug)).size).toBe(blogPosts.length)

    for (const post of blogPosts) {
      expect(post.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
      expect(post.author.length).toBeGreaterThan(0)
      expect(post.title.length).toBeGreaterThan(10)
      // Search results truncate document titles beyond about 65 characters.
      expect((post.metaTitle ?? post.title).length).toBeLessThanOrEqual(65)
      // Search results and social cards truncate longer descriptions.
      expect(post.description.length).toBeGreaterThanOrEqual(50)
      expect(post.description.length).toBeLessThanOrEqual(160)
      expect(post.coverAlt.length).toBeGreaterThan(20)
      expect(post.tags.length).toBeGreaterThan(0)
      expect(post.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/u)
      expect(Number.isNaN(Date.parse(post.publishedAt))).toBe(false)
    }
  })

  it('pairs every post with one Markdown body and a light and dark cover, and leaves no orphans', () => {
    const slugs = new Set(blogPosts.map(post => post.slug))
    const bodies = readdirSync(bodyDirectory).filter(file => file.endsWith('.md'))
    const covers = new Set(readdirSync(coverDirectory).filter(file => file.endsWith('.png')))
    const expectedCovers = new Set([...slugs].flatMap(slug => [`${slug}.png`, `${slug}-dark.png`]))

    expect(new Set(bodies.map(file => file.replace(/\.md$/u, '')))).toEqual(slugs)
    expect(covers).toEqual(expectedCovers)

    for (const file of expectedCovers) expect(existsSync(new URL(file, coverDirectory))).toBe(true)
  })

  it('counts topics by how often posts use them', () => {
    const base = getBlogPost('what-makes-a-ui-primitive')
    const posts: BlogPostMetadata[] = [
      { ...base, tags: ['motion', 'ux'] },
      { ...base, tags: ['ux', 'forms'] }
    ]

    expect(getBlogTopicCounts(posts)).toEqual([
      { count: 2, topic: 'ux' },
      { count: 1, topic: 'motion' },
      { count: 1, topic: 'forms' }
    ])
    expect(getBlogTopicCounts([])).toEqual([])
  })

  it('relates posts by shared topics, then recency, and never includes the post itself', () => {
    const base = getBlogPost('what-makes-a-ui-primitive')
    const current: BlogPostMetadata = { ...base, slug: 'current', tags: ['motion', 'ux'] }
    const posts: BlogPostMetadata[] = [
      current,
      { ...base, publishedAt: '2026-01-01', slug: 'two-shared', tags: ['motion', 'ux'] },
      { ...base, publishedAt: '2026-03-01', slug: 'one-shared-new', tags: ['ux'] },
      { ...base, publishedAt: '2026-02-01', slug: 'one-shared-old', tags: ['motion'] },
      { ...base, publishedAt: '2026-04-01', slug: 'unrelated', tags: ['forms'] }
    ]

    expect(getRelatedBlogPosts(current, posts).map(post => post.slug)).toEqual([
      'two-shared',
      'one-shared-new',
      'one-shared-old'
    ])
    expect(getRelatedBlogPosts(current, posts, 5).at(-1)?.slug).toBe('unrelated')
    expect(getRelatedBlogPosts(current, [current])).toEqual([])
    expect(getRelatedBlogPosts(current, posts, 0)).toEqual([])
  })

  it('gives each body a table of contents and leaves the page title to the layout', () => {
    for (const post of blogPosts) {
      const body = readBody(post.slug)
      const prose = proseLines(body)

      expect(body.startsWith('---')).toBe(false)
      expect(prose.some(line => line.startsWith('# '))).toBe(false)
      expect(prose.filter(line => /^## \S/u.test(line)).length).toBeGreaterThanOrEqual(3)
    }
  })

  it('never publishes a post dated in the future', () => {
    for (const post of publishedBlogPosts) expect(post.publishedAt <= today).toBe(true)
  })

  it('never links a published post to a draft that readers cannot open', () => {
    const published = new Set(publishedBlogPosts.map(post => post.slug))

    for (const post of publishedBlogPosts) {
      for (const [, slug] of readBody(post.slug).matchAll(/\]\(\/blog\/([a-z0-9-]+)\)/gu))
        expect(published.has(slug ?? '')).toBe(true)
    }
  })
})

describe('blog visibility', () => {
  it('keeps drafts out of published lists, the feed source, and search', () => {
    const drafts = blogPosts.filter(post => post.draft)
    const searchLinks = new Set(docsSearchIndex.map(item => item.href))

    expect(drafts.length).toBeGreaterThan(0)

    for (const draft of drafts) {
      expect(publishedBlogPosts).not.toContain(draft)
      expect(searchLinks.has(getBlogPostHref(draft))).toBe(false)
    }

    for (const post of publishedBlogPosts) expect(searchLinks.has(getBlogPostHref(post))).toBe(true)
  })

  it('shows drafts only when the development server asks for them', () => {
    expect(getVisibleBlogPosts()).toEqual(publishedBlogPosts)
    expect(getVisibleBlogPosts({ includeDrafts: true })).toHaveLength(blogPosts.length)
  })

  it('orders posts newest first', () => {
    const dates = getVisibleBlogPosts({ includeDrafts: true }).map(post => post.publishedAt)

    expect(dates).toEqual([...dates].sort().reverse())
  })
})

describe('blog helpers', () => {
  it('resolves posts by slug and rejects unknown slugs', () => {
    for (const post of blogPosts) expect(getBlogPost(post.slug)).toBe(post)

    expect(() => getBlogPost('not-a-post')).toThrow('Unknown blog post: not-a-post')
  })

  it('builds canonical post routes', () => {
    expect(getBlogPostHref({ slug: 'motion-with-intent' })).toBe('/blog/motion-with-intent')
  })

  it('formats dates in UTC so a post never shows the previous day', () => {
    expect(formatBlogDate('2026-08-13')).toBe('August 13, 2026')
    expect(formatBlogDate('2027-01-01')).toBe('January 1, 2027')
  })

  it('links readers to the neighboring posts and stops at either end', () => {
    const posts = getVisibleBlogPosts({ includeDrafts: true })
    const [newest, middle, oldest] = [posts[0], posts[1], posts.at(-1)]

    if (!newest || !middle || !oldest) throw new Error('Expected at least three posts')

    expect(getAdjacentBlogPosts(middle.slug, posts)).toEqual({ newer: newest, older: posts[2] })
    expect(getAdjacentBlogPosts(newest.slug, posts).newer).toBeUndefined()
    expect(getAdjacentBlogPosts(oldest.slug, posts).older).toBeUndefined()
    expect(getAdjacentBlogPosts('not-a-post', posts)).toEqual({})
  })
})
