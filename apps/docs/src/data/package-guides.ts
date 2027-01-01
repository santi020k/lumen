import { lumenPackages } from '@santi020k/lumen-core'

import releaseManifest from '../../../../registry/release-manifest.json' with { type: 'json' }

import { lumen7 } from './release-state'
import { swiftPackageUrl, swiftPackageVersion } from './swift-package'

export const packageGroups = [
  { id: 'frameworks', title: 'Framework adapters', description: 'Install the adapter that matches your application.' },
  {
    id: 'native',
    title: 'SwiftUI and HarmonyOS',
    description: 'Choose the Swift package in Xcode or install the ArkUI pilot in your HarmonyOS module.'
  },
  {
    id: 'android',
    title: 'Android and Wear OS',
    description:
      'Enable mavenCentral() in settings.gradle.kts. Paste each line inside dependencies in the target module’s build.gradle.kts. Each add-on includes the foundation.'
  },
  {
    id: 'rust',
    title: 'Rust',
    description: 'Run Cargo in your existing Dioxus or GPUI app. Choose the adapter that matches your renderer.'
  },
  {
    id: 'foundations',
    title: 'Shared foundations',
    description: 'Tokens, utilities, icons, and the package entry point.'
  },
  {
    id: 'integrations',
    title: 'Optional integrations',
    description: 'Add form adapters, connect coding agents or check your code with a linter.'
  }
] as const

interface PackageGuidance {
  devDependency?: boolean
  peers?: string
  directory: string
  description: string
  group: (typeof packageGroups)[number]['id']
  href: string
}

const packageGuidance: Record<string, PackageGuidance> = {
  '@santi020k/lumen': {
    directory: 'lumen',
    description: 'Shared styles, themes and the Lumen CLI. Source edits with the v7 CLI require TypeScript 5.9 or 6.',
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
    description: 'For Expo or React Native 0.86.2+ with React 19.2+. Only date and time fields need the native picker.',
    peers: 'react-native-svg',
    group: 'frameworks',
    href: '/docs/react-native/installation'
  },
  '@santi020k/lumen-react-hook-form': {
    directory: 'react-hook-form',
    description:
      'Connect composite controls to React Hook Form in React 19+. Keep both Lumen packages on the same major.',
    peers: '@santi020k/lumen-react react-hook-form@^7.76.0',
    group: 'integrations',
    href: '/docs/forms/react-hook-form'
  },
  '@santi020k/lumen-dots': {
    directory: 'dots',
    description: 'Mount Dot Studio artwork on any web page with a single JavaScript function.',
    group: 'integrations',
    href: '/docs/components/dot-scene#standalone'
  },
  '@santi020k/eslint-plugin-lumen': {
    directory: 'eslint-plugin-lumen',
    description: 'Check public imports, component props and accessibility with ESLint flat config.',
    peers: 'eslint',
    devDependency: true,
    group: 'integrations',
    href: '/docs/packages#lint-setup'
  },
  '@santi020k/lumen-biome': {
    directory: 'lumen-biome',
    description: 'Check imports and suggest Lumen controls and design tokens in JSX with Biome.',
    peers: '@biomejs/biome',
    devDependency: true,
    group: 'integrations',
    href: '/docs/packages#lint-setup'
  },
  '@santi020k/lumen-mcp': {
    directory: 'mcp',
    description: 'A Model Context Protocol server that gives coding agents real component contracts.',
    group: 'integrations',
    href: '/docs/mcp'
  }
}

interface PackageGuide extends PackageGuidance {
  command: string
  manager: 'npm' | 'Swift Package Manager' | 'Maven Central' | 'crates.io' | 'OHPM'
  name: string
  packageName: string
  previewSource?: 'GitHub'
  registry: string
  slug: string
  version: string
  stable?: { command: string; version: string }
}

const { release } = releaseManifest
const npmVersions: Readonly<Record<string, { version: string }>> = release.npm.packages

export const packageGuides: PackageGuide[] = [
  ...lumenPackages
    .filter(pkg => pkg.packageName.startsWith('@'))
    .map(pkg => ({ name: pkg.name, packageName: pkg.packageName })),
  { name: 'Lumen Dots', packageName: '@santi020k/lumen-dots' },
  { name: 'Lumen MCP', packageName: '@santi020k/lumen-mcp' },
  { name: 'Lumen ESLint plugin', packageName: '@santi020k/eslint-plugin-lumen' },
  { name: 'Lumen Biome plugin', packageName: '@santi020k/lumen-biome' }
].map((pkg): PackageGuide => {
  const guide = packageGuidance[pkg.packageName]

  const version = npmVersions[pkg.packageName]?.version

  if (!guide || !version) throw new Error(`Missing package guidance or version for ${pkg.packageName}`)

  return {
    ...pkg,
    ...guide,
    command: guide.peers ? `${pkg.packageName} ${guide.peers}` : pkg.packageName,
    manager: 'npm',
    registry: `https://www.npmjs.com/package/${pkg.packageName}`,
    slug: pkg.packageName.replaceAll('@santi020k/', ''),
    version
  }
})

// The Swift mirror and the four optional Android artifacts start with v7.
// Keep the working v6 pins alongside preview examples until publication is verified.
const composeGuides: Record<string, { name: string; description: string }> = {
  'lumen-compose': {
    name: 'Lumen Compose',
    description: 'Themes, tokens and components for Android phones and tablets with minSdk 23 or later.'
  },
  'lumen-compose-wear': {
    name: 'Lumen Wear OS',
    description: 'Watch components for a separate Wear OS module with minSdk 30 or later.'
  },
  'lumen-compose-icons': {
    name: 'Compose icons',
    description: 'Use LumenIcons for the shared catalog or LumenIconCatalog for name lookup.'
  },
  'lumen-compose-phone': {
    name: 'Compose phone fields',
    description: 'Add phone input, country flags, formatting and validation.'
  },
  'lumen-compose-qr': {
    name: 'Compose QR codes',
    description: 'Render LumenQRCode or encode a QR code with the ZXing encoder.'
  },
  'lumen-compose-fonts': {
    name: 'Compose fonts',
    description: 'Bundle the theme fonts and enable them with withBundledFont().'
  }
}

const composeV6 = '6.1.0'

const composePackage = (packageName: string, published: boolean): PackageGuide => {
  const [group, slug] = packageName.split(':')
  const guide = slug && composeGuides[slug]

  if (!group || !slug || !guide) throw new Error(`Missing Compose guidance for ${packageName}`)

  const wear = slug === 'lumen-compose-wear'
  const hasStable = wear || slug === 'lumen-compose'
  const dependency = (version: string) => `implementation("${packageName}:${version}")`

  return {
    ...guide,
    command: dependency(release.compose.version),
    directory: wear ? 'compose/wear' : 'compose',
    group: 'android',
    href: wear ? '/docs/wearables#wear-os' : '/docs/android/installation',
    manager: 'Maven Central',
    packageName,
    registry:
      hasStable || published
        ? `https://central.sonatype.com/artifact/${group}/${slug}`
        : 'https://repo.maven.apache.org/maven2/com/santi020k/',
    slug,
    version: release.compose.version,
    ...(!published && hasStable ? { stable: { command: dependency(composeV6), version: composeV6 } } : {})
  }
}

const rustPackage = (
  { crate, version }: { crate: string; version: string },
  name: string,
  description: string,
  href: string
): PackageGuide => ({
  command: `cargo add ${crate}`,
  description,
  directory: crate.slice('lumen-'.length),
  group: 'rust',
  href,
  manager: 'crates.io',
  name,
  packageName: crate,
  registry: `https://crates.io/crates/${crate}`,
  slug: crate,
  version
})

// The pilot publishes independently of the coordinated release. Pin only a verified OHPM version.
const arkuiVersion = '6.0.0'
const arkuiName = '@santi020k/lumen-arkui'
const swiftV6 = { command: 'https://github.com/santi020k/lumen', version: '6.1.0' }

export const getNativePackageGuides = (published: boolean): PackageGuide[] => [
  {
    command: swiftPackageUrl,
    description:
      'In Xcode, choose File → Add Package Dependencies, paste the URL and select the matching exact version. Link LumenUI to the app or LumenWidgetUI to the widget extension.',
    directory: 'swift',
    group: 'native',
    href: '/docs/apple/installation',
    manager: 'Swift Package Manager',
    name: 'Lumen SwiftUI and WidgetKit',
    packageName: 'LumenUI',
    registry: published ? swiftPackageUrl : swiftV6.command,
    slug: 'lumen-swift',
    version: swiftPackageVersion,
    ...(published ? {} : { stable: swiftV6 })
  },
  {
    command: `ohpm install ${arkuiName}@${arkuiVersion}`,
    description:
      'HarmonyOS NEXT 5.0+ pilot. The registry release is independent of Lumen 7. See the guide for a pinned source checkout.',
    directory: 'arkui',
    group: 'native',
    href: 'https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md#native-arkui-adapter-pilot',
    manager: 'OHPM',
    name: 'Lumen ArkUI',
    packageName: arkuiName,
    registry: `https://ohpm.openharmony.cn/ohpm/${arkuiName}`,
    slug: 'lumen-arkui',
    version: arkuiVersion
  },
  ...release.compose.artifacts.map(name => composePackage(name, published)),
  rustPackage(
    release.dioxus,
    'Lumen Dioxus',
    'Components for Dioxus 0.7 on web, desktop, mobile and Dioxus Native.',
    '/docs/frameworks/dioxus#install-title'
  ),
  rustPackage(
    release.gpuiTheme,
    'Lumen GPUI Theme',
    'Standalone tokens and presets with optional fonts and icons for GPUI.',
    '/docs/frameworks/gpui#install-title'
  ),
  {
    ...rustPackage(
      release.gpuiFonts,
      'Lumen GPUI Fonts',
      'Six variable TrueType fonts for GPUI. Theme users can enable the fonts feature instead.',
      '/docs/frameworks/gpui#install-title'
    ),
    ...(!published && {
      previewSource: 'GitHub' as const,
      registry: 'https://github.com/santi020k/lumen/tree/release/v7.0.0/packages/gpui-fonts'
    })
  },
  rustPackage(
    release.gpui,
    'Lumen GPUI',
    'Controls, themes and AI widgets for apps using gpui-kit 1.0.',
    '/docs/frameworks/gpui#lumen-gpui-title'
  ),
  rustPackage(
    release.gpuiCe,
    'Lumen GPUI CE',
    'Controls, themes and AI widgets for GPUI Community Edition 0.3.',
    '/docs/frameworks/gpui#lumen-gpui-ce-title'
  )
]

export const nativePackages = getNativePackageGuides(lumen7.published)
export const allPackageGuides = [...packageGuides, ...nativePackages]

export const getPackageGuide = (packageName: string): PackageGuide => {
  const guide = allPackageGuides.find(pkg => pkg.packageName === packageName)

  if (!guide) throw new Error(`Missing install instructions for ${packageName}`)

  return guide
}

export const packageChoices = [
  { href: '#lumen-astro', label: 'An Astro site', packageName: '@santi020k/lumen-astro' },
  { href: '#lumen-react', label: 'A React or Next.js app', packageName: '@santi020k/lumen-react' },
  { href: '#lumen-elements', label: 'Any framework or plain HTML', packageName: '@santi020k/lumen-elements' },
  { href: '#lumen-react-native', label: 'A React Native or Expo app', packageName: '@santi020k/lumen-react-native' },
  { href: '#lumen-swift', label: 'SwiftUI or WidgetKit', packageName: 'LumenUI · LumenWidgetUI' },
  { href: '#lumen-compose', label: 'Android or Wear OS', packageName: 'lumen-compose' },
  { href: '#lumen-arkui', label: 'HarmonyOS NEXT', packageName: '@santi020k/lumen-arkui' },
  { href: '#lumen-dioxus', label: 'A Rust app with Dioxus', packageName: 'lumen-dioxus' },
  { href: '#lumen-gpui-theme', label: 'GPUI or GPUI CE', packageName: 'lumen-gpui-theme' },
  { href: '#lumen-dots', label: 'Standalone dot art for the web', packageName: '@santi020k/lumen-dots' },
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
