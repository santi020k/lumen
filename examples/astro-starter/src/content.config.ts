import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

/** Front matter every post must have. Astro validates each file with it when the site builds. */
export const blogSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  author: z.string().default('Alex Morgan'),
  tags: z.array(z.string()).default([]),
  /** Lumen `Graphic` artwork for the post card and header. */
  cover: z.enum(['glow', 'grid', 'orbit']).default('grid'),
  coverTone: z.enum(['accent', 'brand', 'neutral']).default('brand'),
  featured: z.boolean().default(false),
  /** Drafts stay out of the blog index, post pages, and feed. */
  draft: z.boolean().default(false)
})

export type BlogPostData = z.output<typeof blogSchema>

const blog = defineCollection({
  // A file URL keeps this folder correct when another project, such as the Lumen docs, registers the collection.
  loader: glob({ base: new URL('./content/blog', import.meta.url), pattern: '**/*.md' }),
  schema: blogSchema
})

export const collections = { blog }
