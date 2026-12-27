import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { loadConfig, plan } from './incremental-ci.mjs'

const config = loadConfig(JSON.parse(readFileSync(new URL('./incremental-ci.json', import.meta.url), 'utf8')))
const all = Object.keys(config.jobs).sort()
const previous = 'a'.repeat(40)
const repository = 'example/lumen'
const baseSha = 'b'.repeat(40)
const headSha = 'c'.repeat(40)
const jobs = async (paths, headRef = 'release/v7.2.0', failed = '') => {
  const context = {
    eventName: 'pull_request',
    repository,
    headRepo: repository,
    headRef,
    number: 1,
    headSha,
    baseSha,
    runId: 2,
    labels: []
  }
  const run = {
    id: 1,
    event: 'pull_request',
    path: '.github/workflows/ci.yml',
    head_sha: previous,
    head_branch: headRef,
    head_repository: { full_name: repository },
    pull_requests: [{ number: 1, base: { sha: baseSha }, head: { sha: previous } }],
    created_at: new Date().toISOString(),
    status: 'completed'
  }
  const api = async path => {
    if (path.includes('/runs?')) return { workflow_runs: [run] }
    if (path.includes('/jobs?'))
      return {
        jobs: Object.values(config.jobs).flatMap(job =>
          job.names.map(name => ({
            name,
            head_sha: previous,
            conclusion: name === failed ? 'failure' : 'success'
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
    inputs: ['scripts/incremental-ci.json', 'scripts/incremental-ci.mjs']
  })
  return all.filter(job => result.jobs[job])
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
      ['browser-contracts', 'native-android', 'native-android-device']
    ],
    ['apps/playground-apple/Sources/App.swift', []],
    ['apps/playground-apple/Store/Screenshots/iphone-02-examples-light.png', ['browser-contracts']],
    ['Package.resolved', []],
    ['packages/swift/Sources/Lumen/Button.swift', ['mcp-node-20']],
    ['packages/react-native/src/Button.tsx', ['browser-contracts', 'mcp-node-20', 'react-native-captures']],
    ['apps/playground-react-native/App.tsx', ['browser-contracts', 'react-native-captures']],
    ['apps/playground-harmony/index.ts', ['react-native-captures']],
    ['apps/playground-arkui/entry/src/main/ets/Index.ets', []],
    ['packages/dioxus/tests/doc_examples.rs', []],
    ['packages/dioxus/assets/lumen-dots.generated.js', ['browser-contracts', 'mcp-node-20']],
    ['packages/gpui/src/lib.rs', []],
    ['packages/gpui-theme/themes/lumen-paper.json', ['browser-contracts', 'mcp-node-20']],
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
    'apps/docs/src/pages/index.astro',
    'README.md',
    'new-top-level-file.txt'
  ]) {
    assert.deepEqual(await jobs([path]), all, path)
    assert.deepEqual(await jobs(['packages/gpui/src/lib.rs', path]), all, path)
  }
})
