import { execFileSync } from 'node:child_process'
import { appendFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { captureOwners, referenceSlugs } from './capture-references.mjs'

// The Android capture lanes may compare a subset of the catalog only when the whole pull request,
// compared with its base, edits only reviewed component sources or their committed references. Any other
// input (playground or library code, comparator, catalog, wear captures, deletions, renames) keeps
// the complete catalog. The scope reads the whole pull request diff, never a follow-up delta, so
// every component outside the subset is byte-identical to the base branch for each revision that
// can reuse a lane result.
export const manifest = 'apps/docs/src/data/native-component-captures.json'
export const catalogPath = 'apps/playground-android/scripts/component-capture-catalog.generated.txt'
const reference = /^apps\/docs\/public\/native-components\/android\/([a-z0-9-]+)\.webp$/u

export const androidReferenceSlugs = (paths, catalog, before, after) =>
  referenceSlugs(paths, catalog, before, after, 'android')

/**
 * @param {readonly string[]} paths
 * @param {string} base
 * @param {string} head
 * @param {{ full?: boolean, git?: (...args: string[]) => string }} [options]
 */
export function androidCaptureComponents(paths, base, head, { full = false, git } = {}) {
  if (full) return ''
  const implementation = captureOwners('android', paths)
  if (implementation) return implementation
  if (!paths.length || !paths.every(path => reference.test(path) || path === manifest)) return ''
  const run = git ?? ((...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  try {
    // Deletions, renames and type changes aren't reference refreshes.
    if (run('diff', '--no-renames', '--diff-filter=m', '--name-only', `${base}...${head}`).trim()) return ''
    const catalog = run('show', `${head}:${catalogPath}`)
    const read = revision => JSON.parse(run('show', `${revision}:${manifest}`))
    const revisions = paths.includes(manifest) ? [read(run('merge-base', base, head).trim()), read(head)] : []
    return androidReferenceSlugs(paths, catalog, ...revisions)
  } catch {
    // A partial checkout may lack historical blobs: keep the complete catalog.
    return ''
  }
}

// React Native takes slugs directly. Reject additions, removals, and edits to unselected entries.
export function reactNativeReferenceSlugs(paths, before, after) {
  const catalog = before.captures
    .filter(entry => entry.platform === 'react-native')
    .map(entry => entry.slug)
    .join('\n')
  return referenceSlugs(paths, catalog, before, after, 'react-native')
}

function reactNativeComponents(paths, base, head) {
  if (!paths.some(path => path.startsWith('apps/docs/public/native-components/react-native/'))) return ''
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
  try {
    if (git('diff', '--no-renames', '--diff-filter=m', '--name-only', `${base}...${head}`).trim()) return ''
    const read = revision => JSON.parse(git('show', `${revision}:${manifest}`))
    return reactNativeReferenceSlugs(paths, read(git('merge-base', base, head).trim()), read(head))
  } catch {
    return ''
  }
}

// Only static documentation and image changes can use the two Chromium viewports alone.
export const chromiumOnly = paths =>
  paths.length > 0 &&
  paths.every(path =>
    /^(?:docs\/.*\.md|apps\/docs\/(?:public\/.*\.(?:webp|png|jpg)|src\/content\/.*\.md)|\.changeset\/.*\.md)$/u.test(
      path
    )
  )

const runCli = async () => {
  const values = new Map()
  const rest = process.argv.slice(2)
  for (let index = 0; index < rest.length; index += 2) values.set(rest[index], rest[index + 1])
  const base = values.get('--base')
  const head = values.get('--head')
  const output = values.get('--output')
  if (!base || !head || !output) throw new Error('--base, --head and --output are required')
  // Release pull requests and the full label always compare every component.
  const full = process.env.IS_RELEASE_PR === 'true' || process.env.FULL_REQUESTED === 'true'
  const { changedPaths } = await import('./classify-workflow-paths.mjs')
  const paths = full ? [] : changedPaths(base, head)
  const components = androidCaptureComponents(paths, base, head, { full })
  const native = captureOwners('react-native', paths) || reactNativeComponents(paths, base, head)
  await appendFile(output, `react-native=${native}\nchromium-only=${chromiumOnly(paths)}\n`)
  await appendFile(output, `components=${components}\n`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli()
}
