import { lumenPackages } from '@santi020k/lumen-core'

import { dioxusCrate, dioxusGuideHref, dioxusInstallCommand } from './dioxus'

export const packageGroups = [
  { id: 'frameworks', title: 'Framework adapters', description: 'Install the adapter that matches your application.' },
  { id: 'foundations', title: 'Shared foundations', description: 'Tokens, utilities, icons, and the package entry point.' },
  { id: 'integrations', title: 'Optional integrations', description: 'Add form adapters or connect coding agents when you need them.' }
] as const

type PackageGroupId = typeof packageGroups[number]['id']

export interface PackageGuide {
  group: PackageGroupId
  href: string
  /** The command that adds the package to a project. */
  install: string
  name: string
  packageName: string
  registry: 'crates.io' | 'npm'
  registryHref: string
  slug: string
}

const packageGuidance: Record<string, { group: PackageGroupId, href: string }> = {
  '@santi020k/lumen': { group: 'foundations', href: '/docs' },
  '@santi020k/lumen-core': { group: 'foundations', href: '/docs/foundations' },
  '@santi020k/lumen-tokens': { group: 'foundations', href: '/docs/foundations#installation' },
  '@santi020k/lumen-icons-brand': { group: 'foundations', href: '/docs/brand-icons' },
  '@santi020k/lumen-astro': { group: 'frameworks', href: '/docs/frameworks/astro' },
  '@santi020k/lumen-react': { group: 'frameworks', href: '/docs/frameworks/react' },
  '@santi020k/lumen-elements': { group: 'frameworks', href: '/docs/frameworks/elements' },
  '@santi020k/lumen-react-native': { group: 'frameworks', href: '/docs/react-native/installation' },
  '@santi020k/lumen-react-hook-form': { group: 'integrations', href: '/docs/forms/react-hook-form' },
  '@santi020k/lumen-mcp': { group: 'integrations', href: '/docs/mcp' }
}

const npmPackageGuides: PackageGuide[] = [
  ...lumenPackages.filter(pkg => pkg.packageName.startsWith('@')).map(pkg => ({ name: pkg.name, packageName: pkg.packageName })),
  { name: 'Lumen MCP', packageName: '@santi020k/lumen-mcp' }
].map((pkg): PackageGuide => {
  const guide = packageGuidance[pkg.packageName]

  if (!guide) throw new Error(`Missing package guidance for ${pkg.packageName}`)

  return {
    ...pkg,
    ...guide,
    install: `pnpm add ${pkg.packageName}`,
    registry: 'npm',
    registryHref: `https://www.npmjs.com/package/${pkg.packageName}`,
    slug: pkg.packageName.replaceAll('@santi020k/', '')
  }
})

const crateGuides: PackageGuide[] = [
  {
    group: 'frameworks',
    href: dioxusGuideHref,
    install: dioxusInstallCommand,
    name: 'Lumen Dioxus',
    packageName: dioxusCrate.name,
    registry: 'crates.io',
    registryHref: `https://crates.io/crates/${dioxusCrate.name}`,
    slug: dioxusCrate.name
  }
]

export const packageGuides: PackageGuide[] = [...npmPackageGuides, ...crateGuides]

export const worldMapTopics = [
  { href: '/docs/web/world-map', label: 'WorldMap guide', description: 'Explore navigation, regional views, and reusable country data.' },
  { href: '/docs/web/world-map/destinations', label: 'Destination examples', description: 'Fit highlighted countries and customize regional map themes.' },
  { href: '/docs/components/world-map', label: 'Component API', description: 'Compare Astro, React, and Elements usage and props.' }
] as const
