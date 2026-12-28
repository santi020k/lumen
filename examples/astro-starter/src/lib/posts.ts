import { getCollection, type render } from 'astro:content'
import type { MarkdownHeading } from 'astro'

import { type BlogPostData, blogSchema } from '../content.config'
import { isStarterPageEnabled, site } from '../site'

type IsAny<Value> = 0 extends 1 & Value ? true : false

type RenderEntry = Parameters<typeof render>[0]

/**
 * The entry Astro's `render()` accepts. `astro dev` and `astro sync` generate its exact type; until they run,
 * `render()` takes `any`, so a blog-entry object stands in and keeps `any` out of these helpers.
 */
type BlogEntry = IsAny<RenderEntry> extends true ? { readonly collection: 'blog' } : RenderEntry

/** A published post: its id, Markdown body, validated front matter, and the entry to `render()`. */
export interface BlogPost {
  id: string
  body: string
  data: BlogPostData
  entry: BlogEntry
}

const isEntryList = (value: unknown): value is readonly unknown[] => Array.isArray(value)

const isBlogEntry = (value: unknown): value is BlogEntry =>
  typeof value === 'object' && value !== null && Reflect.get(value, 'collection') === 'blog'

/**
 * Reads one collection entry through the same schema Astro validated it with, so the helpers below stay
 * typed even before `astro sync` has generated the collection types.
 */
const toBlogPost = (entry: unknown): BlogPost => {
  if (!isBlogEntry(entry)) throw new TypeError('Expected an entry from the blog collection.')

  const id: unknown = Reflect.get(entry, 'id')
  const body: unknown = Reflect.get(entry, 'body')

  if (typeof id !== 'string') throw new TypeError('Expected a blog entry with an id.')

  const data = blogSchema.safeParse(Reflect.get(entry, 'data'))

  if (!data.success) throw new TypeError(`The front matter of blog post "${id}" is invalid: ${data.error.message}`)

  return { id, body: typeof body === 'string' ? body : '', data: data.data, entry }
}

/**
 * Published posts, newest first. Empty when `site.config.json` leaves the blog out, so post pages, cards,
 * feed items, and links to them disappear with it.
 */
export const getPublishedPosts = async (): Promise<BlogPost[]> => {
  if (!isStarterPageEnabled('blog')) return []

  const entries: unknown = await getCollection('blog')

  return (isEntryList(entries) ? entries : [])
    .map(toBlogPost)
    .filter(post => !post.data.draft)
    .sort((left, right) => right.data.pubDate.valueOf() - left.data.pubDate.valueOf())
}

const wordsPerMinute = 220

/** Whole minutes to read the Markdown body, at least one. */
export const readingMinutes = (post: BlogPost): number => {
  let words = 0
  let inWord = false

  // A linear scan instead of a split keeps long bodies cheap and avoids regular expressions.
  for (const character of post.body) {
    const isSpace = character === ' ' || character === '\n' || character === '\t' || character === '\r'

    if (!isSpace && !inWord) words += 1

    inWord = !isSpace
  }

  return Math.max(1, Math.round(words / wordsPerMinute))
}

/** The post the blog index leads with: the newest marked `featured`, else the newest. Expects newest first. */
export const pickFeaturedPost = (posts: readonly BlogPost[]): BlogPost | undefined =>
  posts.find(post => post.data.featured) ?? posts[0]

/** The posts before and after one post in a newest-first list. */
export const getAdjacentPosts = (
  posts: readonly BlogPost[],
  id: string
): { newer: BlogPost | undefined; older: BlogPost | undefined } => {
  const index = posts.findIndex(post => post.id === id)

  if (index < 0) return { newer: undefined, older: undefined }

  return { newer: posts[index - 1], older: posts[index + 1] }
}

/** Every tag the posts use, once each, in alphabetical order. */
export const collectTags = (posts: readonly BlogPost[]): string[] =>
  [...new Set(posts.flatMap(post => post.data.tags))].sort((left, right) => left.localeCompare(right, site.locale))

// Front matter dates are calendar days, which Astro reads as midnight UTC. Formatting in UTC keeps the day.
const dateFormat = new Intl.DateTimeFormat(site.locale, { dateStyle: 'medium', timeZone: 'UTC' })

/** A post date as readable text, such as "Nov 24, 2026". */
export const formatPostDate = (date: Date): string => dateFormat.format(date)

/** A post date for a `datetime` attribute, such as "2026-11-24". */
export const postDateTime = (date: Date): string => date.toISOString().slice(0, 10)

/** Up to two initials for an author avatar, such as "AM" for Alex Morgan. */
export const authorInitials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')

/** One table of contents entry, shaped for Lumen `Anchor` items. */
export interface PostContentsItem {
  depth: 2 | 3
  href: string
  label: string
}

/** Second- and third-level headings from `render(post).headings`, in document order. */
export const postContents = (headings: readonly MarkdownHeading[]): PostContentsItem[] =>
  headings.flatMap(heading =>
    heading.depth === 2 || heading.depth === 3
      ? [{ depth: heading.depth, href: `#${encodeURIComponent(heading.slug)}`, label: heading.text }]
      : []
  )
