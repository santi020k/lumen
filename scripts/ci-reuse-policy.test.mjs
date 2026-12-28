import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { classifyApplePaths, classifyCiPaths } from './classify-workflow-paths.mjs'
import { gate, loadConfig, plan } from './incremental-ci.mjs'

const ci = loadConfig(JSON.parse(readFileSync(new URL('./incremental-ci.json', import.meta.url), 'utf8')))
const apple = loadConfig(
  JSON.parse(readFileSync(new URL('./incremental-apple.json', import.meta.url), 'utf8')),
  JSON.parse(readFileSync(new URL('../quality-impact.json', import.meta.url), 'utf8'))
)
const policy = name =>
  loadConfig(JSON.parse(readFileSync(new URL(`./incremental-${name}.json`, import.meta.url), 'utf8')))
const gpui = policy('gpui-theme')
const dioxus = policy('dioxus')
const figma = policy('figma-plugin')
const all = Object.keys(ci.jobs).sort()
const previous = 'a'.repeat(40)
const repository = 'example/lumen'
const baseSha = 'b'.repeat(40)
const headSha = 'c'.repeat(40)
const jobs = async (
  paths,
  headRef = 'release/v7.2.0',
  failed = '',
  {
    config = ci,
    prior = {},
    labels = [],
    unavailable = false,
    olderSuccess = false,
    stepResults = {},
    missingStep = '',
    details = false,
    jobSha = previous,
    eventName = 'pull_request'
  } = {}
) => {
  const context = {
    eventName,
    repository,
    headRepo: repository,
    headRef,
    number: 1,
    headSha,
    baseSha,
    runId: 3,
    labels
  }
  const original = {
    id: 2,
    display_title: `PR #1 · base ${baseSha}`,
    event: 'pull_request',
    path: `.github/workflows/${config.workflow}`,
    head_sha: previous,
    head_branch: headRef,
    head_repository: { full_name: repository },
    pull_requests: [{ number: 1, base: { sha: baseSha }, head: { sha: previous } }],
    created_at: new Date().toISOString(),
    status: 'completed'
  }
  const run = { ...original, ...prior }
  const api = async path => {
    if (unavailable) throw new Error('offline')
    if (path.includes('/runs?')) return { workflow_runs: olderSuccess ? [run, { ...original, id: 1 }] : [run] }
    if (path.includes('/jobs?'))
      return {
        jobs: Object.values(config.jobs).flatMap(job =>
          [...job.names, ...(job.workspaceStep ? ['Build workspace (22.x)'] : [])].map(name => ({
            name,
            steps:
              name === missingStep
                ? []
                : [
                    {
                      name: name === 'Build workspace (22.x)' ? job.workspaceStep : config.requiredSteps[name],
                      conclusion: path.includes('/runs/2/') ? (stepResults[name] ?? 'success') : 'success'
                    }
                  ],
            head_sha: jobSha,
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
      config === apple ? 'scripts/incremental-apple.json' : `scripts/incremental-${config.workflow.slice(0, -4)}.json`,
      'scripts/incremental-ci.mjs'
    ]
  })
  if (details) return result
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
    ['apps/playground-harmony/index.ts', []],
    ['apps/playground-arkui/entry/src/main/ets/Index.ets', []],
    ['packages/dioxus/tests/doc_examples.rs', []],
    ['packages/dioxus/assets/lumen-dots.generated.js', ['accessibility', 'browser-contracts', 'mcp-node-20']],
    ['packages/gpui/src/lib.rs', ['mcp-node-20']],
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
  const every = Object.keys(apple.jobs).sort()
  assert.deepEqual(await selected(['docs/guide.md']), ['visual'])
  assert.deepEqual(await selected(['packages/swift/Sources/Lumen/Button.swift']), [
    'captures',
    'swift-checks',
    'visual'
  ])
  assert.deepEqual(await selected(['quality-impact.json']), every)
  assert.deepEqual(await selected(['unowned.txt']), every)
  assert.deepEqual(await selected([], 'Run Apple watch'), ['swift-checks'])
  for (const name of ['Build native capture products', 'Apple capture group 3', 'Apple captures'])
    assert.deepEqual(await selected([], name), ['captures'])
  const workflow = readFileSync(new URL('../.github/workflows/apple-native.yml', import.meta.url), 'utf8')
  for (const step of Object.values(apple.requiredSteps)) assert.ok(workflow.includes(`- name: ${step}\n`))
  for (const id of every)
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
      ...(path.endsWith('native-components.ts') ? ['mcp-node-20'] : []),
      'native-android-device',
      'react-native-captures'
    ])
    assert.deepEqual(await jobs([path], 'feat/apple', '', { config: apple }), ['captures', 'swift-checks', 'visual'])
  }
})

test('Apple placeholders require an older real execution and cannot conceal missing proof', async () => {
  const selected = (stepResults, olderSuccess = false) =>
    jobs([], 'feat/apple', '', { config: apple, stepResults, olderSuccess })
  assert.deepEqual(
    await jobs([], 'feat/apple', '', { config: apple, missingStep: 'Apple visual', olderSuccess: true }),
    ['visual']
  )
  assert.deepEqual(await selected({ 'Apple visual': 'skipped' }), ['visual'])
  assert.deepEqual(await selected({ 'Apple visual': 'skipped' }, true), [])
  assert.deepEqual(await selected({ 'Apple visual': 'failure' }, true), ['visual'])
  assert.deepEqual(await selected({ 'Apple captures': 'skipped' }), ['captures'])
  assert.deepEqual(
    await jobs(['tests/visual/baselines.json'], 'feat/apple', '', { config: apple }),
    Object.keys(apple.jobs).sort()
  )
  assert.deepEqual(await jobs(['packages/react-native/src/Button.tsx'], 'feat/apple', '', { config: apple }), [
    'react-native',
    'visual'
  ])
  assert.deepEqual(await jobs(['packages/react/src/Button.tsx'], 'feat/apple', '', { config: apple }), [
    'framework-visual',
    'visual'
  ])
})

test('Rust consumers respect the shared theme, mirrored sources and independent failures', async () => {
  const selected = (path, failed = '') => jobs([path], 'feat/gpui', failed, { config: gpui })
  assert.deepEqual(await selected('packages/gpui/src/lib.rs'), ['gpui'])
  assert.deepEqual(await selected('packages/gpui/src/dots/model.rs'), ['gpui', 'gpui-ce'])
  assert.deepEqual(await selected('packages/gpui-ce/src/lib.rs'), ['gpui-ce'])
  assert.deepEqual(await selected('packages/gpui-fonts/Cargo.toml'), Object.keys(gpui.jobs).sort())
  assert.deepEqual(await selected('docs/guide.md', 'GPUI example (gpui-ce)'), ['examples'])
  assert.deepEqual(await jobs(['docs/guide.md'], 'feat/dioxus', 'Native and desktop gallery', { config: dioxus }), [
    'renderers'
  ])
  assert.deepEqual(await jobs(['packages/dioxus/Cargo.lock'], 'feat/dioxus', '', { config: dioxus }), [
    'compatibility',
    'renderers'
  ])
})

test('Figma native exports are independent and the candidate requires selected results', async () => {
  const selected = path => jobs([path], 'feat/figma', '', { config: figma })
  assert.deepEqual(await selected('packages/swift/Sources/Button.swift'), ['apple-exports'])
  assert.deepEqual(await selected('apps/playground-android/app/build.gradle.kts'), ['mobile-exports'])
  assert.deepEqual(await selected('apps/figma-plugin/src/convert.ts'), ['apple-exports', 'mobile-exports'])
  assert.deepEqual(await selected('tests/figma/editor.spec.ts'), [])
  const results = result =>
    gate({
      plan: {
        result: 'success',
        outputs: { jobs: JSON.stringify({ 'apple-exports': false, 'mobile-exports': true }) }
      },
      'apple-exports': { result: 'skipped' },
      'mobile-exports': { result }
    })
  assert.deepEqual(results('success'), [])
  for (const result of ['failure', 'cancelled', 'skipped']) assert.equal(results(result).length, 1)
})

test('standalone workflows only reuse on PRs with a successful plan and matching inputs', async () => {
  for (const config of [figma, gpui, dioxus]) {
    const ids = Object.keys(config.jobs).sort()
    const workflow = readFileSync(new URL(`../.github/workflows/${config.workflow}`, import.meta.url), 'utf8')
    assert.ok(workflow.includes(`plan --config scripts/incremental-${config.workflow.slice(0, -4)}.json`))
    if (config === figma) {
      assert.ok(workflow.includes('needs: [plan, apple-exports, mobile-exports]'))
      assert.ok(workflow.includes('command: gate'))
      assert.match(workflow, /needs: \$\{\{ toJSON\(needs\) \}\}/u)
    } else {
      assert.ok(!workflow.split('  crate:\n')[1].split('    steps:')[0].includes('needs: plan'))
    }
    for (const id of ids) {
      const job = workflow.split(`\n  ${id}:\n`)[1].split('\n    runs-on:')[0]
      assert.ok(job.includes('needs: plan'))
      assert.ok(job.includes(`needs.plan.result != 'success' || needs.plan.outputs.run-${id} != 'false'`))
    }
    const run = (paths, options = {}) => jobs(paths, 'feat/pr', '', { config, ...options })
    assert.deepEqual(await run(['docs/guide.md']), [])
    for (const path of [
      'unknown.txt',
      'pnpm-lock.yaml',
      'scripts/incremental-ci.mjs',
      `.github/workflows/${config.workflow}`
    ])
      assert.deepEqual(await run([path]), ids)
    for (const options of [
      { eventName: 'push' },
      { eventName: 'workflow_dispatch' },
      { unavailable: true },
      { labels: ['ci:full'] }
    ])
      assert.deepEqual(await run([], options), ids)
  }
})

test('live PR links cannot replace the event base or the job head', async () => {
  const pull_requests = [{ number: 1, base: { sha: baseSha }, head: { sha: headSha } }]
  assert.deepEqual(await jobs([], 'feat/example', '', { prior: { pull_requests } }), [])
  assert.deepEqual(await jobs([], 'feat/example', '', { jobSha: headSha }), all)
  for (const prior of [
    { display_title: undefined },
    { display_title: `PR #1 · base ${previous}`, pull_requests },
    { display_title: `PR #2 · base ${baseSha}`, pull_requests },
    { pull_requests: [] },
    { pull_requests: [...pull_requests, ...pull_requests] }
  ])
    assert.deepEqual(await jobs([], 'feat/example', '', { prior, olderSuccess: true }), all)
  for (const config of [ci, apple, dioxus, gpui, figma]) {
    const source = readFileSync(new URL(`../.github/workflows/${config.workflow}`, import.meta.url), 'utf8')
    assert.ok(
      source.includes(
        "format('PR #{0} · base {1}', github.event.pull_request.number, github.event.pull_request.base.sha)"
      )
    )
  }
})

test('MCP source readers and Swift version checks invalidate their previous results', async () => {
  for (const path of [
    'packages/swift-widget/README.md',
    'packages/gpui/src/lib.rs',
    'packages/gpui/README.md',
    'apps/docs/src/data/docs.ts',
    'apps/docs/src/data/arkui-components.generated.ts',
    'apps/docs/src/data/native-components.ts',
    'apps/playground-harmony/README.md',
    'docs/harmonyos.md'
  ]) {
    assert.ok(classifyCiPaths([path]).mcp, path)
    assert.ok((await jobs([path])).includes('mcp-node-20'), path)
  }
  for (const path of [
    '.github/actions/setup-playwright/action.yml',
    '.github/scripts/apple-capture-products.mjs',
    '.github/scripts/apple-capture-shard.mjs'
  ]) {
    assert.deepEqual(await jobs([path], 'feat/apple', '', { config: apple }), Object.keys(apple.jobs).sort())
  }
  for (const path of ['docs/native-components.md', 'docs/playgrounds.md', 'docs/ai-usage.md']) {
    assert.ok(classifyApplePaths([path]).swift, path)
    assert.ok((await jobs([path], 'feat/apple', '', { config: apple })).includes('swift-checks'), path)
  }
})

test('replay small follow-ups from release PRs 146 and 154', async () => {
  for (const paths of [
    ['tests/frameworks/framework-conformance.spec.ts', 'tests/frameworks/list-box.spec.ts'],
    ['apps/docs/src/styles/global.css', 'scripts/check-docs-performance.mjs']
  ]) {
    for (const config of [gpui, dioxus, figma])
      assert.deepEqual(await jobs(paths, 'release/v7.1.0', '', { config }), [])
    assert.deepEqual(
      await jobs(paths),
      paths[0].startsWith('tests/') ? ['browser-contracts'] : ['accessibility', 'browser-contracts']
    )
  }
})

test('matrix retries isolate failed lanes and respect shared and lane-specific inputs', async () => {
  const selected = (config, paths, failed = '', options = {}) =>
    jobs(paths, 'feat/example', failed, { config, details: true, ...options })
  const browser = 'browser-contracts'
  const framework = await selected(ci, ['tests/frameworks/list-box.spec.ts'])
  assert.deepEqual(framework.matrices[browser], ['frameworks'])
  const failed = await selected(ci, ['tests/frameworks/list-box.spec.ts'], 'Browser interaction contracts (motion)')
  assert.deepEqual(failed.matrices[browser], ['frameworks', 'motion'])
  const shared = await selected(ci, ['pnpm-lock.yaml'])
  assert.deepEqual(shared.matrices[browser], ['interactions-1', 'interactions-2', 'frameworks', 'motion'])
  const watch = await selected(apple, [], 'Run Apple watch')
  assert.deepEqual(watch.matrices['swift-checks'], ['watch'])
  const examples = await selected(gpui, [], 'GPUI example (showcase)')
  assert.deepEqual(examples.matrices.examples, ['showcase'])
  const fallback = await selected(ci, [], '', { unavailable: true })
  assert.equal(fallback.full, true)
  assert.equal(fallback.jobs[browser], true)
  assert.equal(fallback.matrices, undefined)
})

test('MCP evaluation requires a successful workspace step on its own matching revision', async () => {
  const run = (paths, options = {}) =>
    jobs(paths, 'feat/mcp', '', { details: true, ...options }).then(result => result.jobs['mcp-node-20:workspace'])
  const workspace = 'Build workspace (22.x)'
  assert.equal(await run(['tests/frameworks/list-box.spec.ts']), false)
  assert.equal(await run(['packages/mcp/evaluations/search-cases.json']), true)
  assert.equal(await run([], { missingStep: workspace }), true)
  assert.equal(await run([], { stepResults: { [workspace]: 'skipped' } }), true)
  assert.equal(await run([], { stepResults: { [workspace]: 'failure' }, olderSuccess: true }), true)
})
