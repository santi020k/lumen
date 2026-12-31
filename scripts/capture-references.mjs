import { isDeepStrictEqual } from 'node:util'

// These Playwright suites never supply device inputs. Keep shared fixtures and all
// native catalogs, tooling and references outside this list.
export const browserOnlySuites = [
  'tests/a11y',
  'tests/editorial',
  'tests/frameworks',
  'tests/product-workflows',
  'tests/rendered-audit',
  'tests/visual'
]

// The comparator reads the gallery after capture. Changes here require a fresh
// comparison, but neither the renderer nor the device interaction tests use them.
const manifest = 'apps/docs/src/data/native-component-captures.json'
export const comparisonFiles = [manifest, 'apps/docs/scripts/sync-native-component-captures.mjs']

// Separate targets that cannot affect the phone app or its screenshot driver.
// Keep the Apple catalog keyed for both comparators, including on Android.
export const watchOnly = [
  'apps/playground-apple/WatchUITests',
  'apps/playground-apple/Sources/LumenWatchPlayground',
  'apps/playground-apple/Supporting/WatchAssets.xcassets'
]
export const androidUnitTests = [
  'packages/compose/src/test',
  ...['fonts', 'icons', 'phone', 'qr', 'wear'].map(module => `packages/compose/${module}/src/test`)
]

export function referenceSlugs(paths, catalog, before, after, platform = 'apple') {
  const known = new Set(catalog.trim().toLowerCase().replaceAll(' ', '-').split(/\r?\n/u))
  const prefix = `apps/docs/public/native-components/${platform}/`
  const selected = new Set()
  if (!paths.length) return ''
  for (const path of paths) {
    if (path === manifest) continue
    if (!path.startsWith(prefix)) return ''
    const name = /^([a-z0-9-]+)\.webp$/u.exec(path.slice(prefix.length))?.[1]
    const slug = name?.endsWith('-dark') && !known.has(name) ? name.slice(0, -'-dark'.length) : name
    if (!slug || !known.has(slug)) return ''
    selected.add(slug)
  }
  if (!selected.size) return ''
  if (paths.includes(manifest)) {
    if (!before || !after) return ''
    // A metadata update may accompany the images. Any other catalog change needs full coverage.
    const unrelated = data => ({
      ...data,
      captures: data.captures.filter(entry => entry.platform !== platform || !selected.has(entry.slug))
    })
    if (!isDeepStrictEqual(unrelated(before), unrelated(after))) return ''
    for (const slug of selected) {
      const entries = data => data.captures.filter(entry => entry.platform === platform && entry.slug === slug)
      if (entries(before).length !== 1 || entries(after).length !== 1) return ''
    }
  }
  return [...selected].sort().join(',')
}

// Reviewed single-screen examples. Shared helpers and grouped examples must keep the full catalog.
const examples = [
  'Agenda',
  'Breadcrumb',
  'Calendar',
  'Carousel',
  'Cascader',
  'ColorPicker',
  'Command',
  'DataTable',
  'KanbanBoard',
  'KanbanColumn',
  'Mentions',
  'QRCode',
  'Rating',
  'Schedule',
  'Stepper',
  'Table',
  'Timeline',
  'Timer',
  'Tooltip',
  'Tour',
  'Transfer',
  'Tree',
  'TreeGrid',
  'TreeSelect'
]
const roots = {
  apple: ['apps/playground-apple/Sources/LumenApplePlayground', 'swift'],
  android: ['apps/playground-android/app/src/main/kotlin/com/santi020k/lumen/playground/compose', 'kt'],
  'react-native': ['apps/playground-react-native/src', 'tsx']
}
const owners = new Map()
for (const [platform, [root, extension]] of Object.entries(roots)) {
  const entries = new Map()
  for (const name of examples) {
    const slug = name === 'QRCode' ? 'qr-code' : name.replaceAll(/([a-z])([A-Z])/gu, '$1-$2').toLowerCase()
    entries.set(`${root}/${name}ParityExample.${extension}`, slug)
    // These primitives have no other phone consumers. Shared controls such as Button are
    // used across many examples and cannot be selected by basename alone.
    if (!['Breadcrumb', 'Carousel', 'Cascader'].includes(name)) continue
    if (platform === 'apple') entries.set(`packages/swift/Sources/LumenUI/${name}Components.swift`, slug)
    if (platform === 'android')
      entries.set(`packages/compose/src/main/kotlin/com/santi020k/lumen/${name}Components.kt`, slug)
    if (platform === 'react-native') entries.set(`packages/react-native/src/${slug}-components.tsx`, slug)
  }
  if (platform === 'apple') entries.set('packages/swift/Sources/LumenUI/BulletChartComponents.swift', 'bullet-chart')
  owners.set(platform, entries)
}

export function captureOwners(platform, paths) {
  const entries = owners.get(platform)
  if (!entries || !paths.length || !paths.every(path => entries.has(path))) return ''
  return [...new Set(paths.map(path => entries.get(path)))].sort().join(',')
}

// Pass example names to the visual suite, which resolves variants against its actual catalog.
export function visualExamples(paths) {
  const names = new Set()
  for (const path of paths) {
    if (path === 'apps/docs/src/components/ButtonMixer.astro') names.add('Button')
    else if (path === 'packages/astro/components/Cascader.astro') names.add('Cascader')
    else if (path === 'packages/astro/components/Carousel.astro') {
      names.add('Carousel')
      names.add('DeviceFrame')
    } else {
      const name = /^apps\/docs\/src\/examples\/(?:glass\/)?([A-Z][A-Za-z0-9]*)\.astro$/u.exec(path)?.[1]
      if (!name) return ''
      names.add(name)
    }
  }
  return [...names].sort().join(',')
}
