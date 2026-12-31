import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { captureOwners, referenceSlugs, visualExamples } from './capture-references.mjs'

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

export { referenceSlugs }

export const implementationSlugs = paths => captureOwners('apple', paths)

export function appleFeedback(paths, base, head) {
  const examples = visualExamples(paths)
  if (examples) return { 'visual-examples': examples }
  const implementation = implementationSlugs(paths)
  // Only the watch target compiles its own app sources. Shared LumenUI edits still run both.
  if (paths.length && paths.every(path => path.startsWith('apps/playground-apple/Sources/LumenWatchPlayground/')))
    return { 'swift-tests': '["watch"]', captures: false }
  if (paths.length && paths.every(path => path.startsWith('apps/playground-apple/Sources/LumenApplePlayground/')))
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
