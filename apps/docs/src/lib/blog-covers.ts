import type { ImageMetadata } from 'astro'

export type BlogCoverScheme = 'dark' | 'light'

const covers = import.meta.glob<{ default: ImageMetadata }>('../assets/blog/*.png', { eager: true })

/**
 * Every post has a light cover at `src/assets/blog/<slug>.png` and a dark one at
 * `src/assets/blog/<slug>-dark.png`, both exported from the same Figma frame.
 */
export const getBlogCover = (slug: string, scheme: BlogCoverScheme = 'light'): ImageMetadata => {
  const file = scheme === 'dark' ? `${slug}-dark` : slug
  const cover = covers[`../assets/blog/${file}.png`]

  if (!cover) throw new Error(`Missing ${scheme} cover image for blog post: ${slug}`)

  return cover.default
}
