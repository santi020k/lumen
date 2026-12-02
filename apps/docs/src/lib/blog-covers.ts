import type { ImageMetadata } from 'astro'

const covers = import.meta.glob<{ default: ImageMetadata }>('../assets/blog/*.png', { eager: true })

/** Every post's cover lives at `src/assets/blog/<slug>.png` so Astro can serve optimized sizes. */
export const getBlogCover = (slug: string): ImageMetadata => {
  const cover = covers[`../assets/blog/${slug}.png`]

  if (!cover) throw new Error(`Missing cover image for blog post: ${slug}`)

  return cover.default
}
