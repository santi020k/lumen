import type { LumenComponentName } from '@santi020k/lumen-core'

type ShowcaseProject = {
  id: string
  category: string
  component: LumenComponentName
  description: string
  name: string
  stack: string
} & ({ href: `https://${string}`; status: 'site' | 'redesign' } | { href: null; status: 'preview' })

// Editorial order for Community and the homepage. The first four are the homepage feature:
// PostLens leads, then Between Contractions, RoadScore and the Santiago Molina portfolio.
// The other live sites, redesigns and preview-only projects follow.
// A redesign links to the existing site. A preview has only local screenshots.
const projects = [
  {
    id: 'postlens',
    category: 'Photo editing',
    component: 'ImageComparison',
    description: 'Drag a divider across a landscape to compare the original photo with the suggested edit.',
    href: 'https://postlens.santi020k.com/#result',
    name: 'PostLens',
    stack: 'Astro · SwiftUI',
    status: 'site'
  },
  {
    id: 'between',
    category: 'Contraction timer',
    component: 'DeviceFrame',
    description: 'Switch between iPhone and Android frames to see the same timer on each platform.',
    href: 'https://between.santi020k.com/',
    name: 'Between Contractions',
    stack: 'Astro · SwiftUI · Compose',
    status: 'redesign'
  },
  {
    id: 'roadscore',
    category: 'Road trip game',
    component: 'AnimatedNumber',
    description: 'Animated counters show how many cards are in the deck and how many ways passengers can score.',
    href: 'https://roadscore.santi020k.com/',
    name: 'RoadScore',
    stack: 'Astro · React Native',
    status: 'redesign'
  },
  {
    id: 'website',
    category: 'Portfolio',
    component: 'SplitText',
    description: 'An animated headline shares the page with a compact index of client work and independent projects.',
    href: 'https://santi020k.com/portfolio/',
    name: 'Santiago Molina',
    stack: 'Astro',
    status: 'site'
  },
  {
    id: 'coolstead',
    category: 'Mac utility',
    component: 'ScrollReveal',
    description: 'Scroll past the cooling fan to see how a video export affects the temperature of a Mac.',
    href: 'https://coolstead.santi020k.com/',
    name: 'Coolstead',
    stack: 'Astro · SwiftUI',
    status: 'site'
  },
  {
    id: 'pawl',
    category: 'Code quality',
    component: 'Tabs',
    description: 'Package manager tabs swap the install command and remember your choice for the next visit.',
    href: 'https://pawl.santi020k.com/',
    name: 'Pawl',
    stack: 'Astro',
    status: 'site'
  },
  {
    id: 'el-culto',
    category: 'Community',
    component: 'Card',
    description: 'Friends in Medellín use illustrated cards to organize game nights and road trips.',
    href: 'https://cult.santi020k.com/en/',
    name: 'El Culto',
    stack: 'Astro',
    status: 'site'
  },
  {
    id: 'doctor',
    category: 'Developer tools',
    component: 'Switch',
    description: 'A single switch previews code fixes and shows how they change a sample site’s health score.',
    href: 'https://doctor.santi020k.com/',
    name: 'Astro Doctor',
    stack: 'Astro',
    status: 'site'
  },
  {
    id: 'quality',
    category: 'Repository checks',
    component: 'CodeTabs',
    description: 'Code tabs group commands by task, from checking changed files to exporting a report.',
    href: 'https://quality.santi020k.com/',
    name: 'Quality',
    stack: 'Astro',
    status: 'site'
  },
  {
    id: 'fenix',
    category: 'Storefront',
    component: 'ToggleGroup',
    description: 'Shoppers can filter streaming services by category without losing the plans they’ve selected.',
    href: 'https://fenixdg.co/en/platforms/',
    name: 'Fenix Digital',
    stack: 'Astro',
    status: 'redesign'
  },
  {
    id: 'og',
    category: 'Social images',
    component: 'Badge',
    description: 'A badge beneath each sample image gives developers the preset name to use in code.',
    href: 'https://og.santi020k.com/#examples',
    name: 'Open Graph',
    stack: 'Astro',
    status: 'redesign'
  },
  {
    id: 'kinjar',
    category: 'Family finance',
    component: 'Progress',
    description: 'Kids set aside practice coins for a bike and watch a progress bar fill as they save.',
    href: null,
    name: 'KinJar',
    stack: 'Astro · React Native',
    status: 'preview'
  },
  {
    id: 'stickers',
    category: 'Sticker gallery',
    component: 'Dialog',
    description: 'A dialog shows how Lu and friends from the Modo apps pack look in light and dark chats.',
    href: null,
    name: 'Stickers by Santi020k',
    stack: 'Astro',
    status: 'preview'
  }
] as const satisfies readonly ShowcaseProject[]

// Capture sources and viewport details live in docs/showcase-captures.json.
export const showcaseProjects = projects.map(project => ({
  ...project,
  desktop: { src: `/use-cases/2026-12/${project.id}-1440.webp`, width: 1440, height: 1000 },
  mobile: { src: `/use-cases/2026-12/${project.id}-390.webp`, width: 390, height: 844 }
}))

/** The four homepage gallery projects, in editorial order. */
export const featuredShowcaseProjects = showcaseProjects.slice(0, 4)
