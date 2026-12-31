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
  exercise: z.enum(['focus', 'templates']).optional(),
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

/** Categories the portfolio filter offers, in order. */
export const projectCategories = ['Product', 'Editorial', 'Brand'] as const

/** Front matter of a portfolio case study in `src/content/projects/`. */
export const projectSchema = z.object({
  title: z.string(),
  description: z.string(),
  client: z.string(),
  category: z.enum(projectCategories),
  year: z.coerce.string(),
  scope: z.array(z.string()).default([]),
  /** The portfolio's original `ProjectArt` drawing for the card and the case study. */
  art: z.enum(['analytics', 'editorial', 'identity', 'storefront']),
  /** Your part in the project, such as "Lead designer". */
  role: z.string().optional(),
  duration: z.string().optional(),
  /** A short note on what changed, shown in the portfolio's case study preview. */
  outcome: z.string().optional(),
  /** Optional captions for the process comparison illustrated by the project artwork. */
  comparison: z.object({ before: z.string(), after: z.string() }).optional(),
  /** Up to four short results the case study leads with. */
  outcomes: z
    // YAML reads `value: 24` as a number; coercing keeps every value printable as written.
    .array(z.object({ value: z.coerce.string(), label: z.string() }))
    .max(4)
    .default([]),
  /** Wide projects take more of the row on large screens. */
  wide: z.boolean().default(false),
  /** Lower numbers come first in the portfolio. */
  order: z.number().default(0),
  /** Drafts stay out of the portfolio, case studies, and search. */
  draft: z.boolean().default(false)
})

export type ProjectData = z.output<typeof projectSchema>

const projects = defineCollection({
  loader: glob({ base: new URL('./content/projects', import.meta.url), pattern: '**/*.md' }),
  schema: projectSchema
})

export const collections = { blog, projects }
