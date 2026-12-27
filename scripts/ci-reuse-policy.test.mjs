import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { classifyApplePaths, classifyCiPaths } from './classify-workflow-paths.mjs'
import { loadConfig, plan } from './incremental-ci.mjs'

const ci = loadConfig(JSON.parse(readFileSync(new URL('./incremental-ci.json', import.meta.url), 'utf8')))
const apple = loadConfig(
  JSON.parse(readFileSync(new URL('./incremental-apple.json', import.meta.url), 'utf8')),
  JSON.parse(readFileSync(new URL('../quality-impact.json', import.meta.url), 'utf8'))
)
const all = Object.keys(ci.jobs).sort()
const previous = 'a'.repeat(40)
const repository = 'example/lumen'
const baseSha = 'b'.repeat(40)
const headSha = 'c'.repeat(40)
const jobs = async (
  paths,
  headRef = 'release/v7.2.0',
  failed = '',
  { config = ci, prior = {}, labels = [], unavailable = false, olderSuccess = false } = {}
) => {
  const context = {
    eventName: 'pull_request',
    repository,
    headRepo: repository,
    headRef,
    number: 1,
    headSha,
    baseSha,
    runId: 3,
    labels
  }
  const run = {
    id: 2,
    event: 'pull_request',
    path: `.github/workflows/${config.workflow}`,
    head_sha: previous,
    head_branch: headRef,
    head_repository: { full_name: repository },
    pull_requests: [{ number: 1, base: { sha: baseSha }, head: { sha: previous } }],
    created_at: new Date().toISOString(),
    status: 'completed',
    ...prior
  }
  const api = async path => {
    if (unavailable) throw new Error('offline')
    if (path.includes('/runs?')) return { workflow_runs: olderSuccess ? [run, { ...run, id: 1 }] : [run] }
    if (path.includes('/jobs?'))
      return {
        jobs: Object.values(config.jobs).flatMap(job =>
          job.names.map(name => ({
            name,
            head_sha: previous,
            conclusion: name === failed && path.includes('/runs/2/') ? 'failure' : 'success'
          }))
        )
      }
    if (path.endsWith(baseSha)) return { status: 'behind', files: [] }
    assert.ok(path.endsWith(headSha))
    return { status: 'ahead', files: paths.map(filename => ({ filename })) }
  }
  const result = await plan({
    config,
    context,
    api,
    inputs: [
      config === apple ? 'scripts/incremental-apple.json' : 'scripts/incremental-ci.json',
      'scripts/incremental-ci.mjs'
    ]
  })
  return Object.keys(config.jobs)
    .sort()
    .filter(job => result.jobs[job])
}

test('ordinary and release PRs retry a failed matrix even for a workflow-only fix', async () => {
  for (const ref of ['feat/button', 'release/v7.2.0', 'release/next']) {
    assert.deepEqual(await jobs(['.github/workflows/stale.yml'], ref, 'Compose device checks (captures)'), [
      'native-android-device'
    ])
  }
})

test('no change reuses every job', async () => {
  assert.deepEqual(await jobs([]), [])
})

test('unrelated workflows rerun nothing beyond their classified gates', async () => {
  assert.deepEqual(await jobs(['.github/workflows/stale.yml']), [])
  assert.deepEqual(await jobs(['.github/workflows/deploy-mcp.yml']), ['mcp-node-20'])
  assert.deepEqual(await jobs(['.github/workflows/publish-compose.yml']), ['native-android', 'native-android-device'])
})

test('ci.yml calls no local reusable workflow, so other workflow files stay isolated', async () => {
  const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8')

  assert.doesNotMatch(workflow, /uses:\s*['"]?\.\/\.github\/workflows\//u)
})

test('individual platform edits rerun only their jobs', async () => {
  const cases = new Map([
    ['packages/compose/lumen/src/main/kotlin/Button.kt', ['mcp-node-20', 'native-android', 'native-android-device']],
    ['apps/playground-android/app/src/main/Main.kt', ['native-android', 'native-android-device']],
    [
      'apps/playground-android/Store/Screenshots/phone-04-components-dark.png',
      ['accessibility', 'browser-contracts', 'native-android', 'native-android-device']
    ],
    ['apps/playground-apple/Sources/App.swift', []],
    ['apps/playground-apple/Store/Screenshots/iphone-02-examples-light.png', ['accessibility', 'browser-contracts']],
    ['Package.resolved', []],
    ['packages/swift/Sources/Lumen/Button.swift', ['mcp-node-20']],
    [
      'packages/react-native/src/Button.tsx',
      ['accessibility', 'browser-contracts', 'mcp-node-20', 'react-native-captures']
    ],
    ['apps/playground-react-native/App.tsx', ['accessibility', 'browser-contracts', 'react-native-captures']],
    ['apps/playground-harmony/index.ts', ['react-native-captures']],
    ['apps/playground-arkui/entry/src/main/ets/Index.ets', []],
    ['packages/dioxus/tests/doc_examples.rs', []],
    ['packages/dioxus/assets/lumen-dots.generated.js', ['accessibility', 'browser-contracts', 'mcp-node-20']],
    ['packages/gpui/src/lib.rs', []],
    ['packages/gpui-theme/themes/lumen-paper.json', ['accessibility', 'browser-contracts', 'mcp-node-20']],
    ['packages/mcp/src/index.ts', ['mcp-node-20']]
  ])

  for (const [path, expected] of cases) assert.deepEqual(await jobs([path]), expected, path)

  assert.deepEqual(await jobs(['apps/playground-apple/Sources/App.swift', 'packages/mcp/src/index.ts']), [
    'mcp-node-20'
  ])
})

test('shared inputs, toolchains and unknown paths rerun every job', async () => {
  for (const path of [
    '.github/workflows/ci.yml',
    '.github/actions/setup-playwright/action.yml',
    'package.json',
    'packages/react-native/package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    '.nvmrc',
    'turbo.json',
    'quality.yml',
    'scripts/incremental-ci.mjs',
    'scripts/classify-workflow-paths.mjs',
    'packages/core/src/index.ts',
    'tokens/lumen.tokens.json',
    '.quality-version',
    'README.md',
    'new-top-level-file.txt'
  ]) {
    assert.deepEqual(await jobs([path]), all, path)
    assert.deepEqual(await jobs(['packages/gpui/src/lib.rs', path]), all, path)
  }
})

test('a follow-up selects web consumers and preserves independent native results', async () => {
  assert.deepEqual(await jobs(['apps/docs/src/pages/index.astro']), ['accessibility', 'browser-contracts'])
  assert.deepEqual(await jobs(['packages/react/src/Button.tsx']), ['accessibility', 'browser-contracts', 'mcp-node-20'])
  assert.deepEqual(await jobs(['tests/a11y/component-interactions.spec.ts']), ['accessibility', 'browser-contracts'])
  assert.deepEqual(await jobs(['.changeset/fix-button.md']), [])
  assert.deepEqual(await jobs([], 'feat/button', 'Accessibility checks (2/2)', { olderSuccess: true }), [
    'accessibility'
  ])
})

test('no reuse for an uncertain comparison, different base or PR, stale run or full label', async () => {
  for (const options of [
    { unavailable: true },
    { labels: ['ci:full'] },
    { prior: { created_at: new Date(0).toISOString() } },
    { prior: { pull_requests: [{ number: 2, base: { sha: baseSha }, head: { sha: previous } }] } },
    { prior: { pull_requests: [{ number: 1, base: { sha: previous }, head: { sha: previous } }] } }
  ])
    assert.deepEqual(await jobs([], 'feat/button', '', options), all)
  assert.deepEqual(await jobs(Array(300).fill('packages/mcp/index.ts')), all)
})

test('Apple requires both Swift lanes and the complete capture pipeline, including comparison', async () => {
  const selected = (paths, failed = '') => jobs(paths, 'feat/apple', failed, { config: apple })
  const both = ['captures', 'swift-checks']
  assert.deepEqual(await selected(['docs/guide.md']), [])
  assert.deepEqual(await selected(['packages/swift/Sources/Lumen/Button.swift']), both)
  assert.deepEqual(await selected(['quality-impact.json']), both)
  assert.deepEqual(await selected(['unowned.txt']), both)
  assert.deepEqual(await selected([], 'Run Apple watch'), ['swift-checks'])
  for (const name of ['Build native capture products', 'Apple capture group 3', 'Apple captures'])
    assert.deepEqual(await selected([], name), ['captures'])
  const workflow = readFileSync(new URL('../.github/workflows/apple-native.yml', import.meta.url), 'utf8')
  for (const id of both)
    assert.ok(workflow.includes(`steps.scope.outputs.full == 'true' || steps.incremental.outputs.run-${id} != 'false'`))
})

test('the initial scope and follow-up graph both cover native capture inputs', async () => {
  for (const path of [
    'apps/docs/scripts/sync-native-component-captures.mjs',
    'apps/docs/src/data/native-components.ts',
    'apps/docs/public/native-components/a.png'
  ]) {
    assert.ok(classifyApplePaths([path]).captures)
    const scope = classifyCiPaths([path])
    assert.ok(scope.android && scope['react-native-captures'])
    assert.deepEqual(await jobs([path]), [
      'accessibility',
      'browser-contracts',
      'native-android-device',
      'react-native-captures'
    ])
    assert.deepEqual(await jobs([path], 'feat/apple', '', { config: apple }), ['captures', 'swift-checks'])
  }
})
