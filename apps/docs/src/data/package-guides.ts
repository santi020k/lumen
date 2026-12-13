import { lumenPackages } from '@santi020k/lumen-core'

import releaseManifest from '../../../../registry/release-manifest.json' with { type: 'json' }

export const packageGroups = [
  { id: 'frameworks', title: 'Framework adapters', description: 'Install the adapter that matches your application.' },
  {
    id: 'foundations',
    title: 'Shared foundations',
    description: 'Tokens, utilities, icons, and the package entry point.'
  },
  {
    id: 'integrations',
    title: 'Optional integrations',
    description: 'Add form adapters or connect coding agents when you need them.'
  }
] as const

interface PackageGuidance {
  directory: string
  description: string
  group: (typeof packageGroups)[number]['id']
  href: string
}

const packageGuidance: Record<string, PackageGuidance> = {
  '@santi020k/lumen': {
    directory: 'lumen',
    description: 'Umbrella entry with the shared stylesheet, themes, and the lumen CLI for create and doctor.',
    group: 'foundations',
    href: '/docs'
  },
  '@santi020k/lumen-core': {
    directory: 'core',
    description: 'Framework-neutral metadata, class helpers, icons, and behavior contracts the adapters share.',
    group: 'foundations',
    href: '/docs/foundations'
  },
  '@santi020k/lumen-tokens': {
    directory: 'tokens',
    description: 'The canonical design token document for tooling and custom adapters.',
    group: 'foundations',
    href: '/docs/foundations#installation'
  },
  '@santi020k/lumen-icons-brand': {
    directory: 'icons-brand',
    description: 'Optional brand marks, such as GitHub and Figma, kept out of the interface icon set.',
    group: 'foundations',
    href: '/docs/brand-icons'
  },
  '@santi020k/lumen-astro': {
    directory: 'astro',
    description: 'Astro components with per-route styles and a progressive-enhancement runtime.',
    group: 'frameworks',
    href: '/docs/frameworks/astro'
  },
  '@santi020k/lumen-react': {
    directory: 'react',
    description: 'React components and hooks with the same props and markup contracts.',
    group: 'frameworks',
    href: '/docs/frameworks/react'
  },
  '@santi020k/lumen-elements': {
    directory: 'elements',
    description: 'Standards-based Web Components for any framework or plain HTML.',
    group: 'frameworks',
    href: '/docs/frameworks/elements'
  },
  '@santi020k/lumen-react-native': {
    directory: 'react-native',
    description: 'Native primitives and theme provider for React Native and Expo.',
    group: 'frameworks',
    href: '/docs/react-native/installation'
  },
  '@santi020k/lumen-react-hook-form': {
    directory: 'react-hook-form',
    description: 'Field adapters that connect React Hook Form to Lumen composite controls.',
    group: 'integrations',
    href: '/docs/forms/react-hook-form'
  },
  '@santi020k/lumen-mcp': {
    directory: 'mcp',
    description: 'A Model Context Protocol server that gives coding agents real component contracts.',
    group: 'integrations',
    href: '/docs/mcp'
  }
}

const npmVersions: Readonly<Record<string, { version: string }>> = releaseManifest.release.npm.packages

export const packageGuides = [
  ...lumenPackages
    .filter(pkg => pkg.packageName.startsWith('@'))
    .map(pkg => ({ name: pkg.name, packageName: pkg.packageName })),
  { name: 'Lumen MCP', packageName: '@santi020k/lumen-mcp' }
].map(pkg => {
  const guide = packageGuidance[pkg.packageName]

  if (!guide) throw new Error(`Missing package guidance for ${pkg.packageName}`)

  return {
    ...pkg,
    ...guide,
    slug: pkg.packageName.replaceAll('@santi020k/', ''),
    version: npmVersions[pkg.packageName]?.version
  }
})

/** SwiftUI and Compose install through their own package managers rather than npm. */
export const nativePackages = [
  {
    description: 'SwiftUI components and themes for iPhone, iPad, Mac, Apple TV, and Apple Watch.',
    href: '/docs/apple/installation',
    manager: 'Swift Package Manager',
    name: 'Lumen SwiftUI',
    directory: 'swift',
    packageName: 'LumenUI',
    version: releaseManifest.release.swift.tag.replace(/^v/u, '')
  },
  {
    description: 'Jetpack Compose components and themes for Android, with a separate Wear OS artifact.',
    href: '/docs/android/installation',
    manager: 'Maven',
    name: 'Lumen Compose',
    directory: 'compose',
    packageName: 'com.santi020k:lumen-compose',
    version: releaseManifest.release.compose.version
  },
  {
    description: 'Rust components for Dioxus on the web, desktop, mobile, and Dioxus Native.',
    href: '/docs/frameworks/dioxus',
    manager: 'Cargo (crates.io)',
    name: 'Lumen Dioxus',
    directory: 'dioxus',
    packageName: 'lumen-dioxus',
    version: releaseManifest.release.dioxus.version
  }
] as const

export const packageChoices = [
  { href: '#lumen-astro', label: 'An Astro site', packageName: '@santi020k/lumen-astro' },
  { href: '#lumen-react', label: 'A React or Next.js app', packageName: '@santi020k/lumen-react' },
  { href: '#lumen-elements', label: 'Any framework or plain HTML', packageName: '@santi020k/lumen-elements' },
  { href: '#lumen-react-native', label: 'A React Native or Expo app', packageName: '@santi020k/lumen-react-native' },
  { href: '#native-packages', label: 'SwiftUI or Jetpack Compose', packageName: 'LumenUI · lumen-compose' },
  { href: '#native-packages', label: 'A Rust app with Dioxus', packageName: 'lumen-dioxus' },
  { href: '#lumen-mcp', label: 'A coding agent', packageName: '@santi020k/lumen-mcp' }
] as const

export const worldMapTopics = [
  {
    href: '/docs/web/world-map',
    label: 'WorldMap guide',
    description: 'Explore navigation, regional views, and reusable country data.'
  },
  {
    href: '/docs/web/world-map/destinations',
    label: 'Destination examples',
    description: 'Fit highlighted countries and customize regional map themes.'
  },
  {
    href: '/docs/components/world-map',
    label: 'Component API',
    description: 'Compare Astro, React, and Elements usage and props.'
  }
] as const
