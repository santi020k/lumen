import { createPresetRenderer } from '@santi020k/og/presets'
import { createImageResponse } from '@santi020k/og/runtime'
import type { APIRoute, GetStaticPaths } from 'astro'

import { getPublishedPosts } from '../../lib/posts'
import { site, starterPages } from '../../site'

// Render at build time. Drafts never get public cards.
export const getStaticPaths = (async () => [
  ...starterPages.map(page => ({
    params: { slug: page.path || 'index' },
    props: { title: page.title, description: page.description, badge: page.label }
  })),
  ...(await getPublishedPosts()).map(({ id, data }) => ({
    params: { slug: `blog/${id}` },
    props: { title: data.title, description: data.description, badge: data.author }
  }))
]) satisfies GetStaticPaths

const renderer = createPresetRenderer({
  brand: { name: site.name },
  pattern: 'dots',
  variant: 'cover',
  theme: { background: '#101014', foreground: '#f4f4f6', accent: '#aa99ff', panel: '#222228', muted: '#aaaab0' }
})

export const GET: APIRoute<{ title: string; description: string; badge: string }> = ({ props }) =>
  createImageResponse(renderer, props, { cacheControl: 'public, max-age=0, must-revalidate' })
