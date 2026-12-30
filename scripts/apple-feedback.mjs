import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'

const manifest = 'apps/docs/src/data/native-component-captures.json'
const catalogPath = 'apps/playground-apple/scripts/component-capture-catalog.generated.txt'
const reference = /^apps\/docs\/public\/native-components\/apple\/([a-z0-9-]+)\.webp$/u
const packageTest = /^(?:packages\/swift(?:-widget)?|apps\/playground-apple)\/Tests\/.+\.swift$/u
const watchTest = /^apps\/playground-apple\/WatchUITests\/.+\.swift$/u
const phoneTest = /^apps\/playground-apple\/UITests\/.+\.swift$/u

// Limit only isolated test edits. Shared code and project configuration still build every consumer.
export function testScope(paths) {
  if (!paths.length || !paths.every(path => packageTest.test(path) || watchTest.test(path) || phoneTest.test(path)))
    return {}
  const checks = []
  if (paths.some(path => packageTest.test(path))) checks.push('swift-package')
  if (paths.some(path => watchTest.test(path))) checks.push('watch')
  return {
    swift: checks.length > 0,
    'swift-tests': JSON.stringify(checks),
    captures: paths.some(path => phoneTest.test(path))
  }
}

export function referenceSlugs(paths, catalog, before, after) {
  const known = new Set(catalog.trim().toLowerCase().replaceAll(' ', '-').split('\n'))
  const selected = new Set()
  for (const path of paths) {
    if (path === manifest) continue
    const name = reference.exec(path)?.[1]
    const slug = name?.endsWith('-dark') && !known.has(name) ? name.slice(0, -5) : name
    if (!slug || !known.has(slug)) return ''
    selected.add(slug)
  }
  if (paths.includes(manifest)) {
    // A metadata update may accompany the images. Any other catalog change needs full coverage.
    const unrelated = data => ({
      ...data,
      captures: data.captures.filter(entry => entry.platform !== 'apple' || !selected.has(entry.slug))
    })
    if (!isDeepStrictEqual(unrelated(before), unrelated(after))) return ''
    for (const slug of selected) {
      const entries = data => data.captures.filter(entry => entry.platform === 'apple' && entry.slug === slug)
      if (entries(before).length !== 1 || entries(after).length !== 1) return ''
    }
  }
  return [...selected].join(',')
}

// Only files whose full set of phone consumers is known. A shared view, model,
// resource or configuration edit invalidates the entire selection.
const phoneOwners = new Map([
  ['packages/swift/Sources/LumenUI/BulletChartComponents.swift', 'bullet-chart'],
  ...['Breadcrumb', 'Carousel', 'Cascader'].flatMap(name => [
    [`packages/swift/Sources/LumenUI/${name}Components.swift`, name.toLowerCase()],
    [`apps/playground-apple/Sources/LumenApplePlayground/${name}ParityExample.swift`, name.toLowerCase()]
  ])
])

export function implementationSlugs(paths) {
  if (!paths.length || !paths.every(path => phoneOwners.has(path))) return ''
  return [...new Set(paths.map(path => phoneOwners.get(path)))].sort().join(',')
}

export function appleFeedback(paths, base, head) {
  const implementation = implementationSlugs(paths)
  // LumenWatchPlayground links the Swift packages, but never the phone playground target.
  // Keep the package build and phone captures for phone-only implementation edits.
  const phoneOnly =
    paths.length > 0 && paths.every(path => path.startsWith('apps/playground-apple/Sources/LumenApplePlayground/'))
  if (phoneOnly)
    return { 'swift-tests': '["swift-package"]', ...(implementation ? { components: implementation } : {}) }
  if (implementation) return { components: implementation }
  if (!paths.length || !paths.every(path => reference.test(path) || path === manifest)) return testScope(paths)
  try {
    const catalog = readFileSync(catalogPath, 'utf8')
    const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    // Deletions, renames and symlinks aren't reference refreshes.
    if (git('diff', '--no-renames', '--diff-filter=m', '--name-only', `${base}...${head}`)) return {}
    const read = revision => JSON.parse(git('show', `${revision}:${manifest}`))
    const revisions = paths.includes(manifest) ? [read(git('merge-base', base, head).trim()), read(head)] : []
    const components = referenceSlugs(paths, catalog, ...revisions)
    return components ? { components } : {}
  } catch {
    // A partial checkout may lack historical blobs.
    return {}
  }
}
