import { createPresetRenderer } from '@santi020k/og/presets'
import { createImageResponse } from '@santi020k/og/runtime'
import type { APIRoute, GetStaticPaths } from 'astro'

import { products } from '../../components/store/products'
import { getPublishedPosts } from '../../lib/posts'
import { getPublishedProjects } from '../../lib/projects'
import { getStarterPages, isStarterPageEnabled, site, starterDetailPath } from '../../site'

// Render at build time. Drafts never get public cards.
export const getStaticPaths = (async () => [
  ...getStarterPages().map(page => ({
    params: { slug: page.path || 'index' },
    props: { title: page.title, description: page.description, badge: page.label }
  })),
  ...(isStarterPageEnabled('ecommerce') ? products : []).map(product => ({
    params: { slug: `${starterDetailPath('ecommerce')}/${product.id}` },
    props: { title: product.name, description: product.story, badge: product.category }
  })),
  ...(isStarterPageEnabled('portfolio') ? await getPublishedProjects() : []).map(({ id, data }) => ({
    params: { slug: `${starterDetailPath('portfolio')}/${id}` },
    props: { title: data.title, description: data.description, badge: data.client }
  })),
  ...(isStarterPageEnabled('blog') ? await getPublishedPosts() : []).map(({ id, data }) => ({
    params: { slug: `${starterDetailPath('blog')}/${id}` },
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
