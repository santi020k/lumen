export interface BlogPostMetadata {
  author: string
  /** Alternative text for the cover in `src/assets/blog/<slug>.png`. */
  coverAlt: string
  description: string
  /**
   * Shorter document title for search results when `title` would be truncated there. The article
   * heading, feed, and listing keep `title`.
   */
  metaTitle?: string
  /**
   * Drafts render only on the development server. Production builds leave them out of pages,
   * the feed, search, the sitemap, and social cards. Remove the flag to publish a post.
   */
  draft?: boolean
  publishedAt: string
  readingTime: string
  slug: string
  tags: readonly string[]
  title: string
  updatedAt?: string
}

const author = 'Santiago Molina'

export const blogPosts: readonly BlogPostMetadata[] = [
  {
    author,
    coverAlt:
      'A panel of primitives, a button, a switch, a field, a checkbox, a badge, and a token chip, each inside a dashed outline labeled with one prop.',
    description:
      'What separates a UI primitive from a component kit or template, and how Lumen 1.0 keeps its API small with shared contracts, roles, and native HTML.',
    publishedAt: '2026-08-13',
    readingTime: '6 min read',
    slug: 'what-makes-a-ui-primitive',
    tags: ['Components', 'Design systems', 'API design', 'Progressive enhancement'],
    title: 'What makes a UI primitive, and why its API stays small'
  },
  {
    author,
    coverAlt:
      'The same notifications card in a browser window, an iPhone, and an Android phone, above one row of shared color roles: canvas, surface, ink, and brand.',
    description:
      'How Lumen shares semantic roles, one token document, and behavior contracts across web, SwiftUI, Compose, and React Native while each stays native.',
    publishedAt: '2026-09-17',
    readingTime: '6 min read',
    metaTitle: 'One design system, native on web, iOS, and Android',
    slug: 'one-design-native-everywhere',
    tags: ['Design systems', 'Design tokens', 'SwiftUI', 'Jetpack Compose', 'React Native'],
    title: 'One design, native everywhere: web, SwiftUI, Compose, and React Native'
  },
  {
    author,
    coverAlt:
      'A toolbar whose Save changes button shows a visible focus ring, an open menu with Rename highlighted, and the Tab, Shift Tab, arrow, Enter, and Esc keys below.',
    description:
      'How Lumen components handle Tab and arrow keys, Escape, focus return, visible focus, target size and reduced motion, and the tests that enforce them.',
    publishedAt: '2026-10-15',
    readingTime: '7 min read',
    metaTitle: 'Accessible by default: keyboard and focus in every component',
    slug: 'accessible-by-default-keyboard-and-focus',
    tags: ['Accessibility', 'Keyboard', 'Focus management', 'WCAG', 'Testing'],
    title: 'Accessible by default: the keyboard and focus contract behind every component'
  },
  {
    author,
    coverAlt:
      'Light and dark panels that list the same color roles, canvas, surface, ink, brand, and danger, above the same notifications card.',
    description:
      'Why Lumen names colors by role, designs foreground and background pairs for contrast, and keeps Paper, Field and dark mode in sync from one token file.',
    publishedAt: '2026-11-12',
    readingTime: '6 min read',
    slug: 'semantic-tokens-that-survive-every-theme',
    tags: ['Design tokens', 'Theming', 'Dark mode', 'Color contrast', 'Cross-platform'],
    title: 'Semantic tokens that survive every theme'
  },
  {
    author,
    coverAlt:
      'Six cards with the same layout in the Paper, Field, Clay, Luminous, Voltage, and Signal themes, each with its own type, color, and corner radius.',
    description:
      'How the Lumen 6 Paper, Luminous, Voltage, Signal, Studio and Classic themes change type, radius and color temperature while sharing one set of semantic roles.',
    draft: true,
    publishedAt: '2026-12-10',
    readingTime: '6 min read',
    slug: 'six-themes-one-set-of-roles',
    tags: ['Theming', 'Design tokens', 'Typography', 'Dark mode', 'Lumen 6'],
    title: 'Six themes, one set of roles: designing the Lumen 6 themes'
  },
  {
    author,
    coverAlt:
      'A Figma variables panel listing color roles, connected by dashed lines to the matching CSS custom properties in a dark code editor.',
    description:
      'Keep Figma and code on one token source: mirror Lumen roles as Figma variables, round-trip theme packs, and catch unbound paints before the handoff.',
    draft: true,
    publishedAt: '2027-01-14',
    readingTime: '6 min read',
    slug: 'from-figma-to-code-without-a-second-palette',
    tags: ['Figma', 'Design tokens', 'Design handoff', 'Theming'],
    title: 'From Figma to code without a second palette'
  },
  {
    author,
    coverAlt:
      'Three option lists side by side: an open Select with Medium chosen, a Combobox filtering place names that start with Col, and a native picker wheel.',
    description:
      "When to use Lumen's Select, Combobox, or NativeSelect: list length, search, mobile pickers, form submission, keyboard support, and progressive enhancement.",
    draft: true,
    publishedAt: '2027-02-11',
    readingTime: '6 min read',
    slug: 'select-combobox-or-native-select',
    tags: ['Forms', 'Accessibility', 'UX', 'Components', 'Keyboard'],
    title: 'Select, Combobox, or NativeSelect: choosing the right option list'
  },
  {
    author,
    coverAlt:
      'An easing curve beside a card sliding into place, and a Reduce motion setting switched on above the prefers-reduced-motion media query.',
    description:
      "When motion helps and when it hurts: Lumen's duration and easing tokens, reduced-motion handling, the motion playground, and the same timing on native.",
    draft: true,
    publishedAt: '2027-03-11',
    readingTime: '6 min read',
    slug: 'motion-with-intent',
    tags: ['Motion', 'Accessibility', 'Reduced motion', 'Design tokens', 'UX'],
    title: 'Motion with intent: transitions that respect the reader'
  }
]

export const blogIndexHref = '/blog'
export const blogFeedHref = '/blog/rss.xml'

export const getBlogPostHref = (post: Pick<BlogPostMetadata, 'slug'>): string => `${blogIndexHref}/${post.slug}`

const newestFirst = (first: BlogPostMetadata, second: BlogPostMetadata): number =>
  second.publishedAt.localeCompare(first.publishedAt)

/** Posts shown on a route, newest first. Pass `includeDrafts` only for the development server. */
export const getVisibleBlogPosts = ({ includeDrafts = false }: { includeDrafts?: boolean } = {}): BlogPostMetadata[] =>
  blogPosts.filter(post => includeDrafts || !post.draft).sort(newestFirst)

export const publishedBlogPosts: readonly BlogPostMetadata[] = getVisibleBlogPosts()

export const getBlogPost = (slug: string): BlogPostMetadata => {
  const post = blogPosts.find(entry => entry.slug === slug)

  if (!post) throw new Error(`Unknown blog post: ${slug}`)

  return post
}

const blogDateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' })

export const formatBlogDate = (date: string): string => blogDateFormat.format(new Date(`${date}T00:00:00Z`))

export interface BlogTopicCount {
  count: number
  topic: string
}

/** Topics across the given posts with how many posts use each, most frequent first, ties in first-seen order. */
export const getBlogTopicCounts = (posts: readonly BlogPostMetadata[]): BlogTopicCount[] => {
  const counts = new Map<string, number>()

  for (const post of posts) for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)

  return [...counts.entries()]
    .map(([topic, count]) => ({ count, topic }))
    .sort((first, second) => second.count - first.count)
}

/**
 * Other posts that share the most topics with this one, newest first among equals. Posts with no
 * shared topic fill any remaining places so the list is never empty while other posts exist.
 */
export const getRelatedBlogPosts = (
  post: BlogPostMetadata,
  posts: readonly BlogPostMetadata[],
  limit = 3
): BlogPostMetadata[] => {
  const topics = new Set(post.tags)

  return posts
    .filter(candidate => candidate.slug !== post.slug)
    .map(candidate => ({ candidate, shared: candidate.tags.filter(tag => topics.has(tag)).length }))
    .sort(
      (first, second) =>
        second.shared - first.shared || second.candidate.publishedAt.localeCompare(first.candidate.publishedAt)
    )
    .slice(0, Math.max(0, limit))
    .map(({ candidate }) => candidate)
}

/** The neighboring posts in reading order, so a reader can continue from the end of an article. */
export const getAdjacentBlogPosts = (
  slug: string,
  posts: readonly BlogPostMetadata[]
): { newer?: BlogPostMetadata; older?: BlogPostMetadata } => {
  const index = posts.findIndex(post => post.slug === slug)

  if (index < 0) return {}

  const newer = posts[index - 1]
  const older = posts[index + 1]

  return { ...(newer ? { newer } : {}), ...(older ? { older } : {}) }
}
