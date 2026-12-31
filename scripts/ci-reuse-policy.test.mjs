import assert from 'node:assert/strict'
import { execFile, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'

import { canaryBrowserMatrix } from './canary-browser-matrix.mjs'
import { classifyApplePaths, classifyCiPaths } from './classify-workflow-paths.mjs'

const execute = promisify(execFile)
const policy = name => {
  const path = `scripts/incremental-${name}.json`
  return { path, ...JSON.parse(readFileSync(path, 'utf8')) }
}
const ci = policy('ci')
const apple = policy('apple')
const performancePolicy = policy('performance')
const gpui = policy('gpui-theme')
const dioxus = policy('dioxus')
const figma = policy('figma-plugin')
const canary = policy('release-canary')
const recordBaseStep = `- name: Record PR base \${{ github.event.pull_request.base.sha }}`
const all = Object.keys(ci.jobs).sort()
const appleSurfaces = ['captures', 'framework-visual', 'react-native', 'swift-checks', 'visual']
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
    jobResults = {},
    missingStep = '',
    missingJobs = [],
    details = false,
    jobSha = previous,
    eventName = 'pull_request',
    // The base recorded by the plan step of run 2; null omits the plan job.
    planBase = baseSha
  } = {}
) => {
  const event = {
    pull_request: {
      number: 1,
      head: { sha: headSha, ref: headRef, repo: { full_name: repository } },
      base: { sha: baseSha },
      labels: labels.map(name => ({ name }))
    }
  }
  const original = {
    id: 2,
    display_title: 'Check Lumen packages and docs · PR #1',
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
  // Replay GitHub responses locally against the same bundled planner as the pinned Action.
  const server = createServer((request, response) => {
    const path = request.url
    response.setHeader('Content-Type', 'application/json')
    if (unavailable) {
      response.writeHead(503)
      response.end('{}')
    } else if (path.includes('/runs?')) {
      response.end(JSON.stringify({ workflow_runs: olderSuccess ? [run, { ...original, id: 1 }] : [run] }))
    } else if (path.includes('/jobs?')) {
      const records = Object.entries(config.jobs).flatMap(([id, job]) => {
        const names = job.lanes ? Object.values(job.lanes).map(lane => lane.name) : [job.name ?? id].flat()
        return names
          .filter(name => !missingJobs.includes(name))
          .map(name => ({
            name,
            head_sha: jobSha,
            steps:
              name === missingStep
                ? []
                : Object.values(job.steps ?? {}).map(step => ({
                    name: step.name,
                    conclusion: path.includes('/runs/2/') ? (stepResults[name] ?? 'success') : 'success'
                  })),
            conclusion: path.includes('/runs/2/')
              ? (jobResults[name] ?? (name === failed ? 'failure' : 'success'))
              : 'success'
          }))
      })
      const recorded = path.includes('/runs/2/') ? planBase : baseSha
      if (recorded !== null)
        records.unshift({
          name: 'Plan',
          head_sha: jobSha,
          conclusion: 'success',
          steps: [{ name: `Record PR base ${recorded}`, conclusion: 'success' }]
        })
      response.end(JSON.stringify({ jobs: records }))
    } else if (path.endsWith(headSha)) {
      response.end(
        JSON.stringify({
          status: 'ahead',
          files: paths.map(filename => (typeof filename === 'string' ? { filename } : filename))
        })
      )
    } else {
      response.writeHead(404)
      response.end('{}')
    }
  })
  const folder = mkdtempSync(join(tmpdir(), 'lumen-ci-'))
  const eventPath = join(folder, 'event.json')
  const output = join(folder, 'output')
  try {
    writeFileSync(eventPath, JSON.stringify(event))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    await execute(process.execPath, ['scripts/quality/incremental-ci.mjs', 'plan', '--config', config.path], {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`,
        GITHUB_TOKEN: 'fixture',
        GITHUB_RUN_ID: '3',
        GITHUB_REPOSITORY: repository,
        GITHUB_EVENT_NAME: eventName,
        GITHUB_EVENT_PATH: eventPath,
        GITHUB_OUTPUT: output
      }
    })
    const selection = readFileSync(output, 'utf8')
      .split('\n')
      .find(line => line.startsWith('selection='))
    const result = JSON.parse(selection.slice('selection='.length))
    if (details) return result
    if (config === apple) {
      const selected = Object.entries(result.steps.checks)
        .filter(([, steps]) => steps.gate)
        .map(([id]) => id)
      if (result.jobs['swift-checks']) selected.push('swift-checks')
      if (result.jobs.captures || result.jobs['capture-build'] || result.jobs['capture-shards'])
        selected.push('captures')
      return selected.sort()
    }
    return Object.keys(config.jobs)
      .sort()
      .filter(job => result.jobs[job])
  } finally {
    server.close()
    rmSync(folder, { recursive: true, force: true })
  }
}

test('ordinary and release PRs retry a failed matrix even for a workflow-only fix', async () => {
  for (const ref of ['feat/button', 'release/v7.2.0', 'release/next']) {
    assert.deepEqual(await jobs(['.github/workflows/stale.yml'], ref, 'Compose device checks (captures-dark)'), [
      'native-android-device'
    ])
  }
})

test('renames invalidate both the old and new inputs', async () => {
  assert.deepEqual(
    await jobs([
      {
        status: 'renamed',
        previous_filename: 'apps/docs/src/pages/index.astro',
        filename: 'apps/playground-android/app/Main.kt'
      }
    ]),
    ['accessibility', 'browser-contracts', 'native-android', 'native-android-device']
  )
})

test('no change reuses every job', async () => {
  assert.deepEqual(await jobs([]), [])
})

test('unrelated workflows rerun nothing beyond their classified gates', async () => {
  assert.deepEqual(await jobs(['.github/workflows/stale.yml']), [])
  assert.deepEqual(await jobs(['.github/workflows/deploy-mcp.yml']), ['mcp-evaluation', 'mcp-node-20'])
  assert.deepEqual(await jobs(['.github/workflows/publish-compose.yml']), ['native-android', 'native-android-device'])
})

test('ci.yml calls no local reusable workflow, so other workflow files stay isolated', async () => {
  const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8')

  assert.doesNotMatch(workflow, /uses:\s*['"]?\.\/\.github\/workflows\//u)
})

test('individual platform edits rerun only their jobs', async () => {
  const cases = new Map([
    [
      'packages/compose/lumen/src/main/kotlin/Button.kt',
      ['mcp-evaluation', 'mcp-node-20', 'native-android', 'native-android-device']
    ],
    ['apps/playground-android/app/src/main/Main.kt', ['native-android', 'native-android-device']],
    [
      'apps/playground-android/Store/Screenshots/phone-04-components-dark.png',
      ['accessibility', 'browser-contracts', 'native-android', 'native-android-device']
    ],
    ['apps/playground-apple/Sources/App.swift', []],
    ['apps/playground-apple/Store/Screenshots/iphone-02-examples-light.png', ['accessibility', 'browser-contracts']],
    ['Package.resolved', []],
    ['packages/swift/Sources/Lumen/Button.swift', ['mcp-evaluation', 'mcp-node-20']],
    [
      'packages/react-native/src/Button.tsx',
      ['accessibility', 'browser-contracts', 'mcp-evaluation', 'mcp-node-20', 'react-native-captures']
    ],
    ['apps/playground-react-native/App.tsx', ['accessibility', 'browser-contracts', 'react-native-captures']],
    ['apps/playground-harmony/index.ts', []],
    ['apps/playground-arkui/entry/src/main/ets/Index.ets', []],
    ['packages/dioxus/tests/doc_examples.rs', []],
    [
      'packages/dioxus/assets/lumen-dots.generated.js',
      ['accessibility', 'browser-contracts', 'mcp-evaluation', 'mcp-node-20']
    ],
    ['packages/gpui/src/lib.rs', ['mcp-evaluation', 'mcp-node-20']],
    [
      'packages/gpui-theme/themes/lumen-paper.json',
      ['accessibility', 'browser-contracts', 'mcp-evaluation', 'mcp-node-20']
    ],
    ['packages/mcp/src/index.ts', ['mcp-evaluation', 'mcp-node-20']]
  ])

  for (const [path, expected] of cases) assert.deepEqual(await jobs([path]), expected, path)

  assert.deepEqual(await jobs(['apps/playground-apple/Sources/App.swift', 'packages/mcp/src/index.ts']), [
    'mcp-evaluation',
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
    'scripts/incremental-ci.json',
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
  assert.deepEqual(await jobs(['packages/react/src/Button.tsx']), [
    'accessibility',
    'browser-contracts',
    'mcp-evaluation',
    'mcp-node-20'
  ])
  assert.deepEqual(await jobs(['tests/a11y/component-interactions.spec.ts']), ['accessibility', 'browser-contracts'])
  assert.deepEqual(await jobs(['.changeset/fix-button.md']), [])
  assert.deepEqual(await jobs([], 'feat/button', 'Accessibility checks (2/2)', { olderSuccess: true }), [
    'accessibility'
  ])
})

test('no reuse for an uncertain comparison, different base or PR, invalid time or full label', async () => {
  for (const options of [
    { unavailable: true },
    { labels: ['ci:full'] },
    { prior: { created_at: new Date(0).toISOString() } },
    { prior: { created_at: 'invalid' } },
    { prior: { created_at: new Date(Date.now() + 24 * 3600_000).toISOString() } },
    { prior: { pull_requests: [{ number: 2, base: { sha: baseSha }, head: { sha: previous } }] } },
    { planBase: previous }
  ])
    assert.deepEqual(await jobs([], 'feat/button', '', options), all)
  assert.deepEqual(await jobs(Array(300).fill('packages/mcp/index.ts')), all)
})

test('PR checks reuse successes for up to seven days with matching inputs and evidence', async () => {
  const hoursAgo = hours => ({ created_at: new Date(Date.now() - hours * 3600_000).toISOString() })
  const fresh = hoursAgo(167)
  const ref = 'feat/unchanged'
  const selection = result => ({ jobs: result.jobs, steps: result.steps, matrix: result.matrix })
  for (const config of [ci, apple, performancePolicy, gpui, dioxus, figma, canary]) {
    // 168 hours is the longest window Quality 6 accepts.
    assert.equal(config.maxAgeHours, 168, config.path)
    const reused = await jobs([], ref, '', { config, prior: fresh, details: true })
    assert.equal(Object.values(reused.jobs).some(Boolean), false, config.path)
    const everything = selection(await jobs([], ref, '', { config, prior: fresh, labels: ['ci:full'], details: true }))
    assert.ok(Object.values(everything.jobs).every(Boolean), config.path)
    for (const options of [
      // An expired success reruns every selected job, lane and step.
      { prior: hoursAgo(168) },
      // Fresh results still require the same base, readable history and unchanged policy inputs.
      { prior: fresh, planBase: previous },
      { prior: fresh, unavailable: true }
    ])
      assert.deepEqual(
        selection(await jobs([], ref, '', { config, details: true, ...options })),
        everything,
        config.path
      )
    assert.deepEqual(
      selection(await jobs([config.path], ref, '', { config, prior: fresh, details: true })),
      everything,
      config.path
    )
  }
  assert.deepEqual(await jobs(['pnpm-lock.yaml'], ref, '', { prior: fresh }), all)
  assert.deepEqual(await jobs([], ref, 'Compose device checks (captures-dark)', { prior: fresh }), [
    'native-android-device'
  ])
  assert.deepEqual(await jobs([], ref, 'Compose device checks (captures-dark)', { prior: hoursAgo(168) }), all)
})

test('Apple requires both Swift lanes and the complete capture pipeline, including comparison', async () => {
  const selected = (paths, failed = '') => jobs(paths, 'feat/apple', failed, { config: apple })
  const every = appleSurfaces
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
  for (const job of Object.values(apple.jobs))
    for (const step of Object.values(job.steps ?? {})) assert.ok(workflow.includes(`- name: ${step.name}\n`))
  for (const id of ['capture-build', 'capture-shards', 'swift-checks']) {
    assert.ok(workflow.includes(`fromJSON(steps.incremental.outputs.jobs)['${id}']`))
  }
  assert.ok(workflow.includes('fromJSON(steps.incremental.outputs.jobs).captures'))
  assert.equal(apple.jobs.captures.steps.comparison.name, 'Compare the complete native catalog')
  assert.equal(apple.jobs.checks.steps.gate.name, 'Run equivalent Apple gate')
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
      ...(path.endsWith('native-components.ts') ? ['mcp-evaluation', 'mcp-node-20'] : []),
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
  assert.deepEqual(await jobs(['tests/visual/baselines.json'], 'feat/apple', '', { config: apple }), appleSurfaces)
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
    'renderers',
    'rust'
  ])
})

test('Figma native exports are independent and the candidate requires selected results', async () => {
  const selected = path => jobs([path], 'feat/figma', '', { config: figma })
  assert.deepEqual(await selected('packages/swift/Sources/Button.swift'), ['apple-exports'])
  assert.deepEqual(await selected('apps/playground-android/app/build.gradle.kts'), ['mobile-exports'])
  assert.deepEqual(await selected('apps/figma-plugin/src/convert.ts'), ['apple-exports', 'mobile-exports', 'web'])
  assert.deepEqual(await selected('tests/figma/editor.spec.ts'), ['web'])
  const results = result => {
    const needs = {
      plan: {
        result: 'success',
        outputs: { jobs: JSON.stringify({ 'apple-exports': false, 'mobile-exports': true }) }
      },
      'apple-exports': { result: 'skipped' },
      'mobile-exports': { result }
    }
    return spawnSync('quality', ['ci', 'incremental', 'gate'], {
      env: { ...process.env, INCREMENTAL_CI_NEEDS: JSON.stringify(needs) }
    }).status
  }
  assert.equal(results('success'), 0)
  for (const result of ['failure', 'cancelled', 'skipped']) assert.equal(results(result), 1)
})

test('standalone workflows only reuse on PRs with a successful plan and matching inputs', async () => {
  for (const config of [figma, gpui, dioxus]) {
    const ids = Object.keys(config.jobs).sort()
    const workflow = readFileSync(new URL(`../.github/workflows/${config.workflow}`, import.meta.url), 'utf8')
    assert.ok(
      workflow.includes(`node scripts/quality/incremental-ci.mjs plan --config ${config.path}`),
      config.workflow
    )
    if (config === figma) {
      assert.ok(workflow.includes('needs: [plan, apple-exports, mobile-exports, web]'))
      assert.ok(workflow.includes('command: gate'))
      assert.match(workflow, /needs: \$\{\{ toJSON\(needs\) \}\}/u)
    } else {
      const gate = workflow.split('  crate:\n')[1].split('  rust:\n')[0]
      assert.ok(gate.includes('needs: [plan, rust]'))
      assert.ok(gate.includes('Check generated sources'))
      assert.ok(gate.includes('"$RESULT" == skipped && "$REUSED" == true'))
    }
    for (const id of ids) {
      const job = workflow.split(`\n  ${id}:\n`)[1].split('\n    runs-on:')[0]
      assert.ok(job.includes(id === 'apple-exports' ? 'needs: [plan, web]' : 'needs: plan'))
      const selector = id.includes('-') ? `['${id}']` : `.${id}`
      assert.ok(job.includes(`needs.plan.result != 'success' || fromJSON(needs.plan.outputs.jobs)${selector}`), id)
    }
    const run = (paths, options = {}) => jobs(paths, 'feat/pr', '', { config, ...options })
    assert.deepEqual(await run(['docs/guide.md']), [])
    for (const path of ['unknown.txt', 'pnpm-lock.yaml', config.path, `.github/workflows/${config.workflow}`])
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
  for (const options of [
    { planBase: null },
    { planBase: previous, prior: { pull_requests } },
    { planBase: 'unrecorded', prior: { pull_requests } }
  ])
    assert.deepEqual(await jobs([], 'feat/example', '', { ...options, olderSuccess: true }), all)
  assert.deepEqual(await jobs([], 'feat/example', '', { prior: { pull_requests: [] } }), all)
  const planner = 'scripts/quality/incremental-ci.mjs'
  const digest = createHash('sha256')
    .update(readFileSync(new URL(`../${planner}`, import.meta.url)))
    .digest('hex')
  for (const config of [ci, apple, dioxus, gpui, figma, performancePolicy, canary]) {
    assert.equal(config.baseFromPlanStep, true)
    assert.equal(config.baseFromRunName, undefined)
    const source = readFileSync(new URL(`../.github/workflows/${config.workflow}`, import.meta.url), 'utf8')
    // Titles stay readable: the PR number only, with the ref name outside pull requests.
    assert.ok(source.includes("format('PR #{0}', github.event.pull_request.number) || github.ref_name"))
    assert.ok(!source.includes('base {1}'))
    // The plan job records the event base in its first step.
    const job = source.split('\n    name: Plan\n')[1]
    assert.ok(job, config.workflow)
    assert.ok(job.includes(`${digest}  ${planner}" | sha256sum --check`), config.workflow)
    assert.ok(job.includes(`node ${planner} plan --config ${config.path}`), config.workflow)
    const [first] = job
      .split('\n    steps:\n')[1]
      .split('\n')
      .filter(line => !line.trim().startsWith('#'))
    assert.equal(first.trim(), recordBaseStep, config.workflow)
  }
})

test('MCP source readers and Swift version checks invalidate their previous results', async () => {
  for (const path of [
    'registry/web-api-baseline.json',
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
    assert.deepEqual(await jobs([path], 'feat/apple', '', { config: apple }), appleSurfaces)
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

test('a release fix to Apple reporting or local hooks keeps unrelated hosted successes', async () => {
  const paths = [
    '.github/workflows/apple-native.yml',
    '.github/scripts/apple-capture-evidence.mjs',
    '.github/scripts/apple-capture-evidence.test.mjs',
    'scripts/check-release-workflows.test.mjs',
    'scripts/pre-push.mjs',
    'scripts/lib/parallel-hooks.mjs',
    'scripts/lib/push-retry.mjs',
    'scripts/pre-push-rust.sh',
    'scripts/pre-push-android.sh',
    'scripts/pre-push-react-native.sh',
    'scripts/ci-retries.json',
    'quality-readiness.json',
    'scripts/quality-pilots.test.mjs',
    'scripts/pilot-release-readiness.mjs',
    'docs/release-readiness.md',
    '.github/workflows/release-readiness.yml',
    'scripts/pre-push-apple.sh',
    'scripts/pre-push-web.sh',
    'scripts/pre-push.test.mjs'
  ]
  const ref = 'release/v7.2.0'
  for (const config of [ci, gpui, dioxus, figma]) {
    assert.deepEqual(await jobs(paths, ref, '', { config }), [])
    assert.deepEqual(await jobs([...paths, 'quality.yml'], ref, '', { config }), Object.keys(config.jobs).sort())
  }
  assert.deepEqual(await jobs(paths, ref, '', { config: apple }), appleSurfaces)
  const retry = await jobs(paths, ref, 'Browser interaction contracts (motion)', { details: true })
  assert.deepEqual(
    retry.matrix['browser-contracts'].include.map(entry => entry.lane),
    ['motion']
  )
})

test('PR 158 starter and gallery fixes reuse unaffected results after a long local push', async () => {
  const paths = [
    'apps/docs/public/native-components/apple/color-scale.webp',
    'apps/docs/public/og/manifest.json',
    'apps/docs/scripts/capture-stable-frame.mjs',
    'apps/docs/scripts/sync-native-component-captures.mjs',
    'apps/docs/src/data/native-component-captures.json',
    'apps/docs/src/data/native-component-capture-sync.test.ts',
    'apps/docs/src/layouts/BaseLayout.astro',
    'apps/docs/src/pages/index.astro',
    'apps/docs/src/styles/global.css',
    'apps/playground-apple/scripts/capture-component-screenshots.sh',
    'docs/playgrounds.md',
    'examples/astro-starter/package.json',
    'examples/astro-starter/pnpm-lock.yaml',
    'examples/astro-starter/pnpm-workspace.yaml',
    'scripts/apple-capture-catalog.test.mjs'
  ]
  const prior = { created_at: new Date(Date.now() - 6 * 3600_000).toISOString() }
  const ref = 'release/v7.2.0'
  const result = await jobs(paths, ref, '', { prior, details: true })
  assert.deepEqual(
    Object.keys(result.jobs)
      .filter(id => result.jobs[id])
      .sort(),
    ['accessibility', 'browser-contracts', 'native-android-device', 'react-native-captures']
  )
  assert.deepEqual(
    result.matrix['native-android-device'].include.map(row => row.lane),
    ['captures-light', 'captures-dark']
  )
  for (const config of [gpui, dioxus]) assert.deepEqual(await jobs(paths, ref, '', { prior, config }), [])
  assert.deepEqual(await jobs(paths, ref, '', { prior, config: figma }), ['apple-exports'])
  const retry = await jobs(paths, ref, 'Compose library', { prior, details: true })
  assert.equal(retry.jobs['native-android'], true)
  assert.deepEqual(await jobs(['docs/import-and-icon-performance.md', 'scripts/lib/docs-performance.mjs']), [])
  assert.deepEqual(await jobs(['docs/import-and-icon-performance.md', 'new-input.txt']), all)
  assert.deepEqual(await jobs(['scripts/apple-toolchain.mjs'], ref, '', { config: gpui }), [
    'examples',
    'gpui',
    'gpui-ce'
  ])
  assert.deepEqual(await jobs(['scripts/apple-toolchain.mjs'], ref, '', { config: figma }), ['apple-exports'])
})

test('a records follow-up reruns web, MCP and React Native consumers but keeps GPUI results', async () => {
  const ref = 'release/v7.2.0'
  const sources = ['packages/core/src/data-grid-edit.ts', 'packages/core/src/filter-builder.ts']
  const unitTests = ['packages/core/src/data-grid-edit.test.ts', 'packages/core/src/filter-builder.test.ts']
  const docs = [
    'apps/docs/src/components/DeferredDots.astro',
    'apps/docs/src/layouts/BaseLayout.astro',
    'apps/docs/src/pages/dots.astro',
    'apps/docs/src/pages/docs/dots.astro',
    'apps/docs/src/pages/registry/lumen-7-contract.json.ts'
  ]
  const paths = [
    ...sources,
    ...unitTests,
    'scripts/consumer-records-browser.mjs',
    'apps/dots/src/lib/scene-flight.ts',
    'packages/lumen/templates/react/operational-records/src/lumen/records-workspace.tsx',
    ...docs
  ]
  assert.deepEqual(await jobs(paths, ref, '', { config: dioxus }), [])
  assert.deepEqual(await jobs([...paths, 'packages/core/src/index.ts'], ref, '', { config: dioxus }), [
    'compatibility',
    'renderers',
    'rust'
  ])
  const consumers = ['accessibility', 'browser-contracts', 'mcp-evaluation', 'mcp-node-20', 'react-native-captures']

  assert.deepEqual(await jobs(paths, ref), consumers)
  // React Native imports the core root entry, so Metro bundles both modules into the captured app.
  for (const path of sources) assert.deepEqual(await jobs([path], ref), consumers, path)
  assert.deepEqual(await jobs(['scripts/consumer-records-browser.mjs'], ref), [])
  assert.deepEqual(await jobs(unitTests, ref), ['browser-contracts'])
  for (const path of docs) assert.deepEqual(await jobs([path], ref), ['accessibility', 'browser-contracts'], path)
  assert.deepEqual(await jobs(paths, ref, '', { config: gpui }), [])
  assert.deepEqual(await jobs([...paths, 'packages/core/src/index.ts'], ref), all)
  assert.deepEqual(await jobs(paths, ref, 'GPUI example (showcase)', { config: gpui }), ['examples'])
})

test('suite edits rerun the lanes that execute them', async () => {
  const lanes = async path => {
    const plan = await jobs([path], 'feat/test', '', { details: true })
    return Object.entries(plan.jobs).flatMap(([id, selected]) =>
      selected ? plan.matrix[id].include.map(row => row.lane) : []
    )
  }
  assert.deepEqual(await lanes('tests/motion/docs-navigation.spec.ts'), ['motion', 'motion-webkit'])
  assert.deepEqual(await lanes('tests/motion/playground-controls.ts'), ['motion', 'motion-webkit', 'first', 'second'])
  assert.deepEqual(await lanes('tests/figma/bundle.spec.ts'), ['frameworks'])
  assert.deepEqual(await lanes('tests/product-workflows/consumer-improvements.spec.ts'), ['first'])
  assert.deepEqual(await lanes('tests/a11y/component-interactions.spec.ts'), [
    'interactions-1',
    'interactions-2',
    'first',
    'second'
  ])
})

test('matrix retries isolate failed lanes and respect shared and lane-specific inputs', async () => {
  const selected = (config, paths, failed = '', options = {}) =>
    jobs(paths, 'feat/example', failed, { config, details: true, ...options })
  const browser = 'browser-contracts'
  const lanes = (result, id) => result.matrix[id].include.map(row => row.lane)
  const framework = await selected(ci, ['tests/frameworks/list-box.spec.ts'])
  assert.deepEqual(lanes(framework, browser), ['frameworks', 'frameworks-other'])
  const failed = await selected(ci, ['tests/frameworks/list-box.spec.ts'], 'Browser interaction contracts (motion)')
  assert.deepEqual(lanes(failed, browser), ['frameworks', 'frameworks-other', 'motion'])
  const shared = await selected(ci, ['pnpm-lock.yaml'])
  assert.deepEqual(lanes(shared, browser), [
    'interactions-1',
    'interactions-2',
    'frameworks',
    'frameworks-other',
    'motion',
    'motion-webkit',
    'coverage'
  ])
  const coverage = await selected(ci, [], 'Browser interaction contracts (coverage)')
  assert.deepEqual(lanes(coverage, browser), ['coverage'])
  const watch = await selected(apple, [], 'Run Apple watch')
  assert.deepEqual(lanes(watch, 'swift-checks'), ['watch'])
  const examples = await selected(gpui, [], 'GPUI example (showcase)')
  assert.deepEqual(lanes(examples, 'examples'), ['showcase'])
  const fallback = await selected(ci, [], '', { unavailable: true })
  assert.equal(fallback.full, true)
  assert.equal(fallback.jobs[browser], true)
  assert.deepEqual(lanes(fallback, browser), lanes(shared, browser))
})

test('retry only failed accessibility shards unless shared inputs changed', async () => {
  const shards = async (paths, failed) => {
    const result = await jobs(paths, 'feat/example', failed, { details: true })
    return result.matrix.accessibility.include.map(row => row.shard)
  }
  assert.deepEqual(await shards([], 'Accessibility checks (1/2)'), [1])
  assert.deepEqual(await shards([], 'Accessibility checks (2/2)'), [2])
  assert.deepEqual(await shards(['tests/a11y/button.spec.ts'], ''), [1, 2])
})

test('Compose device suites retry independently and keep the full fallback', async () => {
  const device = 'native-android-device'
  const instrumentation = 'Compose device checks (instrumentation)'
  const light = 'Compose device checks (captures-light)'
  const dark = 'Compose device checks (captures-dark)'
  const suites = async (paths, failed = '', options = {}) => {
    const result = await jobs(paths, 'feat/compose', failed, { details: true, ...options })
    if (!result.jobs[device]) return []
    return result.matrix[device].include.map(row => {
      assert.equal(row.suite, row.lane)
      if (row.suite !== 'instrumentation') assert.equal(row.suite, `captures-${row.appearance}`)
      return row.suite
    })
  }
  const captures = ['captures-light', 'captures-dark']
  const both = ['instrumentation', ...captures]

  assert.deepEqual(await suites([]), [])
  assert.deepEqual(await suites(['packages/compose/lumen/src/main/kotlin/Button.kt']), both)
  assert.deepEqual(await suites(['.github/workflows/publish-compose.yml']), both)
  for (const path of [
    'apps/playground-android/app/src/main/Main.kt',
    'scripts/verify-phone-captures.sh',
    'scripts/native-capture-retry.sh',
    'scripts/android-capture-scope.mjs',
    'apps/docs/public/native-components/a.png',
    'apps/docs/src/data/native-components.ts'
  ])
    assert.deepEqual(await suites([path]), captures, path)

  // A failed suite reruns alone and never drags its successful siblings into an unrelated follow-up.
  assert.deepEqual(await suites([], light), ['captures-light'])
  assert.deepEqual(await suites([], dark), ['captures-dark'])
  assert.deepEqual(await suites([], instrumentation), ['instrumentation'])
  assert.deepEqual(await suites(['packages/mcp/src/index.ts'], instrumentation), ['instrumentation'])
  assert.deepEqual(await suites(['apps/docs/src/pages/index.astro'], dark), ['captures-dark'])
  assert.deepEqual(await suites(['scripts/verify-phone-captures.sh'], instrumentation), both)
  for (const result of ['cancelled', 'timed_out']) {
    assert.deepEqual(await suites([], '', { jobResults: { [instrumentation]: result } }), ['instrumentation'])
    assert.deepEqual(await suites([], '', { jobResults: { [light]: result } }), ['captures-light'])
  }

  // A skipped suite is not proof: it needs an older real success on the same inputs.
  assert.deepEqual(await suites([], '', { jobResults: { [dark]: 'skipped' } }), ['captures-dark'])
  assert.deepEqual(await suites([], '', { jobResults: { [dark]: 'skipped' }, olderSuccess: true }), [])

  // Shared inputs, an uncertain comparison and the full label select every suite.
  for (const options of [{ unavailable: true }, { labels: ['ci:full'] }])
    assert.deepEqual(await suites([], '', options), both)
  for (const path of ['pnpm-lock.yaml', '.github/workflows/ci.yml', 'scripts/incremental-ci.json'])
    assert.deepEqual(await suites([path]), both, path)

  // The required gate still sees one job, and the display names match the planner lanes.
  const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8')
  const job = workflow.slice(workflow.indexOf(`\n  ${device}:\n`), workflow.indexOf('\n  browser-contracts:\n'))
  assert.ok(job.includes(`matrix: \${{ fromJSON(needs.classify.outputs.matrix)['${device}'] }}`))
  assert.ok(job.includes(`name: Compose device checks (\${{ matrix.suite }})`))
  assert.ok(job.includes(`if: needs.classify.outputs.run-${device} == 'true'`))
  assert.ok(workflow.includes(`for (const job of ['native-android', '${device}',`))
  for (const [id, lane] of Object.entries(ci.jobs[device].lanes)) {
    assert.equal(lane.matrix.suite, id)
    assert.equal(lane.name, `Compose device checks (${id})`)
  }
})

test('MCP evaluation requires a successful workspace step on its own matching revision', async () => {
  const run = (paths, options = {}) =>
    jobs(paths, 'feat/mcp', '', { details: true, ...options }).then(result => result.jobs['mcp-evaluation'])
  const workspace = 'Build workspace (22.x)'
  assert.deepEqual(ci.jobs['mcp-evaluation'].paths, ci.jobs['mcp-node-20'].paths)
  assert.equal(ci.jobs['mcp-evaluation'].steps.evaluate.name, 'Run MCP quality evaluations')
  assert.equal(await run(['tests/frameworks/list-box.spec.ts']), false)
  assert.equal(await run(['packages/mcp/evaluations/search-cases.json']), true)
  assert.equal(await run([], { missingStep: workspace }), true)
  assert.equal(await run([], { stepResults: { [workspace]: 'skipped' } }), true)
  assert.equal(await run([], { stepResults: { [workspace]: 'failure' }, olderSuccess: true }), true)
})

test('mobile retries need an actual passing measurement for each unchanged site', async () => {
  const sites = async (paths, options = {}) => {
    const result = await jobs(paths, 'feat/mobile', '', { config: performancePolicy, details: true, ...options })
    return Object.entries(result.steps.budgets)
      .filter(([, steps]) => steps.measured)
      .map(([site]) => site)
      .sort()
  }
  assert.deepEqual(await sites([]), [])
  assert.deepEqual(await sites(['apps/dots/src/pages/showcase.astro']), ['dots'])
  assert.deepEqual(await sites(['apps/dots/src/lib/studio-links.ts']), ['docs', 'dots'])
  assert.deepEqual(await sites(['examples/astro-starter/src/index.ts']), ['docs'])
  assert.deepEqual(await sites(['apps/docs/src/components/DotStudio.astro']), ['docs', 'dots'])
  assert.deepEqual(await sites([], { missingStep: 'Mobile budgets (docs)' }), ['docs'])
  assert.deepEqual(await sites([], { stepResults: { 'Mobile budgets (dots)': 'failure' } }), ['dots'])
  assert.deepEqual(await sites([], { labels: ['ci:full'] }), ['docs', 'dots'])
})

test('canary reuse preserves shared package checks and retries failed lanes', async () => {
  const config = canary
  const plan = (path, failed = '', options = {}) => jobs([path], 'release/v7.2.0', failed, { config, ...options })
  const allCanaries = ['browser', 'react-native-android']
  assert.deepEqual(await plan('apps/docs/src/styles/global.css'), ['browser'])
  assert.deepEqual(await plan('packages/core/src/index.ts'), allCanaries)
  assert.deepEqual(await plan('unknown.txt'), allCanaries)
  assert.deepEqual(await plan('apps/playground-apple/Home.swift', '', { labels: ['ci:full'] }), allCanaries)
  for (const { name } of Object.values(config.jobs.browser.lanes)) {
    assert.deepEqual(await plan('apps/playground-apple/Home.swift', name), ['browser'])
  }
  assert.deepEqual(await plan('apps/docs/src/pages/index.astro', config.jobs['react-native-android'].name), allCanaries)
})

test('canary retries keep the original partition and require matching execution evidence', async () => {
  const config = canary
  const lanes = Object.values(config.jobs.browser.lanes)
  const plan = async (total, paths, options = {}, ciBrowser = true) => {
    const relevant = lanes.filter(
      lane =>
        lane.matrix.total === total &&
        (lane.matrix.shard !== 1 || total !== 4 || lane.name.includes('standalone') !== ciBrowser)
    )
    const missingJobs = lanes.filter(lane => !relevant.includes(lane)).map(lane => lane.name)
    const result = await jobs(paths, total === 2 ? 'feat/demo' : 'release/v7.2.0', '', {
      config,
      details: true,
      missingJobs,
      ...options
    })
    return canaryBrowserMatrix({
      GITHUB_EVENT_NAME: 'pull_request',
      CI_ACCESSIBILITY: String(total === 2),
      CI_BROWSER: String(ciBrowser),
      PLANNED_JOBS: JSON.stringify(result.jobs),
      PLANNED_MATRIX: JSON.stringify(result.matrix)
    })
  }
  const unrelated = ['apps/playground-apple/Home.swift']
  for (const total of [2, 4]) {
    const rows = Array.from({ length: total }, (_, index) => ({
      name: `Release browser contracts (${index + 1}/${total})`,
      shard: index + 1,
      total
    }))
    assert.deepEqual(await plan(total, unrelated), [])
    for (const row of rows) {
      assert.deepEqual(await plan(total, unrelated, { jobResults: { [row.name]: 'failure' } }), [row])
    }
    assert.deepEqual(await plan(total, ['apps/docs/src/pages/index.astro']), rows)
    assert.deepEqual(await plan(total, unrelated, { unavailable: true }), rows)
    assert.deepEqual(await plan(total, unrelated, { labels: ['ci:full'] }), rows)
    assert.deepEqual(await plan(total, ['unrecognized-input']), rows)
  }
  const standalone = 'Release browser contracts (1/4 standalone)'
  assert.deepEqual(await plan(4, unrelated, { missingJobs: [standalone] }, false), [
    { name: standalone, shard: 1, total: 4 }
  ])
  const manual = canaryBrowserMatrix({ GITHUB_EVENT_NAME: 'workflow_dispatch', PLANNED_JOBS: '{"browser":false}' })
  assert.equal(manual[0].name, standalone)
  assert.deepEqual(
    manual.map(row => row.shard),
    [1, 2, 3, 4]
  )
})

test('core test follow-ups rerun web coverage and retain independent job results', async () => {
  for (const path of [
    'packages/core/src/dot-picture.test.ts',
    'packages/core/src/data-grid-edit.test.ts',
    'packages/core/src/nested/model.test.ts'
  ]) {
    assert.ok(classifyCiPaths([path]).playwright, path)
    const selection = await jobs([path], 'release/v7.2.0', '', { details: true })
    assert.deepEqual(
      Object.keys(selection.jobs).filter(id => selection.jobs[id]),
      ['browser-contracts'],
      path
    )
    assert.deepEqual(
      selection.matrix['browser-contracts'].include.map(row => row.lane),
      ['coverage'],
      path
    )
    for (const config of [gpui, dioxus, figma, policy('release-canary')]) {
      assert.deepEqual(await jobs([path], 'release/v7.2.0', '', { config }), [], path)
    }
    const scope = classifyApplePaths([path])
    for (const surface of ['swift', 'captures', 'visual', 'framework-visual', 'react-native']) {
      assert.equal(scope[surface], false, path)
    }
    assert.equal(classifyApplePaths([path], { full: true }).full, true)
  }
  for (const config of [dioxus, figma, policy('release-canary')]) {
    assert.deepEqual(
      await jobs(['packages/core/src/dot-picture.ts'], 'feat/demo', '', { config }),
      Object.keys(config.jobs).sort()
    )
  }
})

test('the canary action output skips an empty matrix and falls back on missing planner data', () => {
  const folder = mkdtempSync(join(tmpdir(), 'lumen-browser-matrix-'))
  const output = join(folder, 'outputs')
  const run = (planned, include) => {
    writeFileSync(output, '')
    const result = spawnSync(process.execPath, ['scripts/canary-browser-matrix.mjs'], {
      env: {
        GITHUB_EVENT_NAME: 'pull_request',
        GITHUB_OUTPUT: output,
        CI_ACCESSIBILITY: 'false',
        CI_BROWSER: 'true',
        PLANNED_JOBS: JSON.stringify({ browser: planned }),
        PLANNED_MATRIX: JSON.stringify({ browser: { include } })
      }
    })
    assert.equal(result.status, 0, result.stderr.toString())
    const [flag, matrix] = readFileSync(output, 'utf8').trim().split('\n')
    const rows = JSON.parse(matrix.slice('matrix='.length)).include
    assert.equal(flag, `run=${rows.length > 0}`)
    return rows.map(row => [row.shard, row.total])
  }
  try {
    assert.deepEqual(run(false, []), [])
    assert.deepEqual(run(true, [{ lane: 'shard-3-of-4' }]), [[3, 4]])
    assert.deepEqual(run(true, [{ lane: 'shard-1-of-2' }]), [])
    for (const include of [undefined, [], [{ lane: 'invalid' }]]) {
      assert.deepEqual(run(true, include), [
        [1, 4],
        [2, 4],
        [3, 4],
        [4, 4]
      ])
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
