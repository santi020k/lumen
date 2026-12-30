import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { confirmRouteTiming } from './lib/docs-performance.mjs'

// Release readiness and continuous validation stay repeatable: no release version is hard-coded,
// no pull request code runs with a token, and the report never becomes a gate of its own.

const repositoryRoot = resolve(import.meta.dirname, '..')
const read = path => readFile(resolve(repositoryRoot, path), 'utf8')

const [readiness, validation, policies, graph] = await Promise.all([
  read('.github/workflows/release-readiness.yml'),
  read('.github/workflows/continuous-validation.yml'),
  read('quality-readiness.json').then(JSON.parse),
  read('quality-validation.json').then(JSON.parse)
])

const sha = 'a'.repeat(40)
const otherSha = 'b'.repeat(40)

/** Returns the named step’s shell script without YAML indentation. */
function stepScript(source, name) {
  const lines = source.split('\n')
  const start = lines.findIndex(line => line.trim() === `- name: ${name}`)

  assert.notEqual(start, -1, `step ${name}`)

  const run = lines.findIndex((line, index) => index > start && /^\s+run: \|$/u.test(line))
  const next = lines.findIndex((line, index) => index > start && /^\s+- (?:name|uses):/u.test(line))

  assert.ok(run > start && (next === -1 || run < next), `run block of ${name}`)

  const indent = /^ */u.exec(lines[run + 1])[0].length
  const body = []

  for (const line of lines.slice(run + 1)) {
    if (line.trim() && /^ */u.exec(line)[0].length < indent) break

    body.push(line.slice(indent))
  }

  return body.join('\n')
}

/** Runs a workflow step with a mock `gh` and returns its outputs, environment and calls. */
async function runStep(script, env, gh = {}) {
  const root = await mkdtemp(join(tmpdir(), 'lumen-quality-pilot-'))

  try {
    const bin = join(root, 'bin')
    const files = Object.fromEntries(
      ['output', 'env', 'summary', 'calls', 'step.sh'].map(name => [name, join(root, name)])
    )

    await writeFile(files['step.sh'], script)

    await mkdir(bin)

    await writeFile(
      join(bin, 'gh'),
      `#!/bin/bash
printf '%s\\n' "$*" >> "$MOCK_CALLS"
if [[ -n "$MOCK_GH_ERROR" ]]; then printf '%s\\n' "$MOCK_GH_ERROR" >&2; exit 1; fi
if [[ -n "$MOCK_GH_OUTPUT" ]]; then printf '%s\\n' "$MOCK_GH_OUTPUT"; fi
`,
      { mode: 0o755 }
    )

    for (const name of ['output', 'env', 'summary', 'calls']) await writeFile(files[name], '')

    const result = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', files['step.sh']], {
      encoding: 'utf8',
      env: {
        PATH: `${bin}:${process.env.PATH}`,
        GITHUB_OUTPUT: files.output,
        GITHUB_ENV: files.env,
        GITHUB_STEP_SUMMARY: files.summary,
        MOCK_CALLS: files.calls,
        MOCK_GH_OUTPUT: gh.output ?? '',
        MOCK_GH_ERROR: gh.error ?? '',
        RUNNER_TEMP: root,
        ...env
      }
    })
    const parse = text =>
      Object.fromEntries(
        text
          .split('\n')
          .filter(Boolean)
          .map(line => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)])
      )

    return {
      status: result.status,
      stdout: result.stdout,
      stderr: result.stderr,
      outputs: parse(await readFile(files.output, 'utf8')),
      environment: parse(await readFile(files.env, 'utf8')),
      calls: (await readFile(files.calls, 'utf8')).split('\n').filter(Boolean)
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('readiness policies name existing workflows and jobs', async () => {
  for (const policy of policies) {
    const source = await read(policy.workflow.path)

    assert.match(source, new RegExp(`^name: ${policy.workflow.name}$`, 'mu'), policy.workflow.path)

    assert.equal(policy.workflow.event, 'pull_request')

    assert.ok(policy.max_evidence_age_hours <= 4, policy.workflow.name)

    for (const job of policy.jobs) {
      // Matrix and reusable jobs render "Name (value)", "Name value" or "Caller / Callee".
      const stem = job.name.split(' / ')[0].replace(/ \([^)]*\)$/u, '')
      const templated = job.name.replace(/ [^ ]+$/u, '')
      const candidates = [
        `name: ${job.name}\n`,
        `name: ${stem}\n`,
        `name: ${stem} (\${{`,
        `name: ${templated} \${{`,
        `\n  ${job.name}:\n`
      ]

      assert.ok(
        candidates.some(candidate => source.includes(candidate)),
        `${policy.workflow.name}: ${job.name}`
      )

      for (const need of job.needs ?? []) {
        assert.ok(
          policy.jobs.some(other => other.name === need),
          `${job.name} needs ${need}`
        )
      }
    }
  }
})

test('full Apple qualification stays mandatory release evidence', () => {
  const apple = policies.find(policy => policy.workflow.path === '.github/workflows/apple-native.yml')
  const full = apple.jobs.find(job => job.name === 'Apple full qualification')

  assert.equal(full.hosted_only, true)

  assert.deepEqual([...full.needs].sort(), [
    'Apple captures',
    'Apple framework-visual',
    'Apple react-native',
    'Apple swift',
    'Apple visual',
    'Plan'
  ])

  assert.ok(apple.tools.some(tool => tool.name === 'xcode' && tool.compare === 'exact'))
})

test('Quality reproduces the failing mobile site or Apple capture group locally', async () => {
  const jobs = path => policies.find(entry => entry.workflow.path === path).jobs
  const performance = '.github/workflows/docs-performance.yml'
  const workflow = await read(performance)
  const budgets = jobs(performance)
  const sites = ['Mobile budgets (docs)', 'Mobile budgets (dots)']

  assert.deepEqual(budgets.find(job => job.name === 'lighthouse').needs, sites)
  for (const name of sites) {
    const [shell, flags, commands] = budgets.find(job => job.name === name).rerun
    assert.deepEqual([shell, flags], ['sh', '-ec'])
    for (const command of commands.split(' && ')) assert.ok(workflow.includes(command), command)
  }
  const apple = jobs('.github/workflows/apple-native.yml')
  for (const index of ['0', '1', '2', '3']) {
    const job = apple.find(entry => entry.name === `Apple capture group ${index}`)
    assert.deepEqual(job.rerun, ['bash', 'scripts/pre-push-apple.sh', 'capture-group', index])
  }
  // Only the aggregate knows which lanes ran. Keep conditional jobs out of the release gate.
  const ci = jobs('.github/workflows/ci.yml')
  assert.ok(!ci.some(job => job.name.startsWith('Browser interaction contracts')))
  assert.deepEqual(ci.find(job => job.name === 'Build and validate (22.x)').rerun, ['quality', 'ci', 'local'])
})

test('readiness reports follow every policy workflow without becoming a gate', async () => {
  const triggers = /workflow_run:\n\s+#[^\n]*\n\s+workflows: \[([^\]]+)\]/u.exec(readiness)

  assert.ok(triggers)

  assert.deepEqual(
    triggers[1].split(', '),
    policies.map(policy => policy.workflow.name)
  )

  assert.match(readiness, /types: \[completed\]/u)

  // Read-only token, no secrets, and nothing that installs or runs pull request code.
  assert.doesNotMatch(readiness, /: write\b/u)

  assert.doesNotMatch(readiness, /secrets\./u)

  assert.doesNotMatch(readiness, /pull_request_target/u)

  assert.doesNotMatch(readiness, /setup-pnpm|pnpm (?:install|run|exec)|npm (?:ci|install)|node scripts\//u)

  assert.doesNotMatch(readiness, /ref: \$\{\{[^}]*(?:head_sha|head_branch|head\.sha|steps\.pr)/u)

  assert.match(readiness, /sparse-checkout: \|\n\s+\.quality-version\n\s+quality-readiness\.json\n/u)

  assert.match(readiness, /quality-readiness\.json\n\s+scripts\/ci-retries\.json\n/u)

  assert.match(readiness, /persist-credentials: false/u)

  // Only same-repository release pull requests, never superseded runs.
  for (const condition of [
    "github.event.workflow_run.event == 'pull_request'",
    "github.event.workflow_run.conclusion != 'cancelled'",
    'github.event.workflow_run.head_repository.full_name == github.repository',
    "startsWith(github.event.workflow_run.head_branch, 'release/')"
  ]) {
    assert.ok(readiness.includes(condition), condition)
  }

  // Concurrency sits on the job so filtered-out triggers cannot cancel a real report.
  assert.doesNotMatch(readiness, /^concurrency:/mu)

  assert.match(readiness, /^ {4}concurrency:\n {6}group: release-readiness-[^\n]+\n {6}cancel-in-progress: true$/mu)

  // Event values reach the shell only through the environment.
  for (const [, body] of readiness.matchAll(/run: \|\n((?: {10}[^\n]*\n|\n)+)/gu)) {
    assert.doesNotMatch(body, /\$\{\{/u)
  }

  // No other workflow waits for the report, so required checks and approvals are unchanged.
  for (const name of ['ci.yml', 'apple-native.yml', 'release.yml', 'release-canary.yml']) {
    assert.doesNotMatch(await read(`.github/workflows/${name}`), /release-readiness|Release readiness/u, name)
  }
})

test('readiness resolves only the exact head of an open release pull request', async () => {
  const script = stepScript(readiness, 'Resolve the release pull request')
  const base = { REPOSITORY: 'owner/repo', DEFAULT_BRANCH: 'main', RUN_NAME: 'CI' }
  const row = fields => fields.join('\t')
  const release = (overrides = {}) =>
    row(
      Object.values({
        number: 42,
        state: 'OPEN',
        branch: 'release/v9.4.0',
        head: sha,
        base: 'main',
        draft: 'false',
        cross: 'false',
        ...overrides
      })
    )
  const fromRun = (output, extra = {}) =>
    runStep(
      script,
      { ...base, EVENT_NAME: 'workflow_run', RUN_BRANCH: 'release/v9.4.0', RUN_SHA: sha, ...extra },
      { output }
    )

  const ready = await fromRun(release())

  assert.equal(ready.status, 0, ready.stderr)

  assert.deepEqual(ready.outputs, {
    skip: 'false',
    number: '42',
    head: sha,
    branch: 'release/v9.4.0',
    draft: 'false'
  })

  assert.match(ready.calls[0], /^pr list --repo owner\/repo --head release\/v9\.4\.0 --state open --json /u)

  assert.match(ready.calls[0], /isCrossRepository == false/u)

  assert.equal((await fromRun(release({ draft: 'true' }))).outputs.draft, 'true')

  for (const [label, output, extra] of [
    ['moved head', release(), { RUN_SHA: otherSha }],
    ['no pull request', '', {}],
    ['fork', release({ cross: 'true' }), {}],
    ['closed', release({ state: 'MERGED' }), {}],
    ['feature branch', release({ branch: 'feature/readiness' }), {}],
    ['other base', release({ base: 'develop' }), {}]
  ]) {
    const skipped = await fromRun(output, extra)

    assert.equal(skipped.status, 0, `${label}: ${skipped.stderr}`)

    assert.equal(skipped.outputs.skip, 'true', label)

    assert.equal(skipped.outputs.number, undefined, label)
  }

  const invalidHead = await fromRun(release({ head: 'not-a-sha' }))

  assert.equal(invalidHead.status, 1)

  const manual = await runStep(
    script,
    { ...base, EVENT_NAME: 'workflow_dispatch', INPUT_PR: '42' },
    { output: release() }
  )

  assert.equal(manual.status, 0, manual.stderr)

  assert.equal(manual.outputs.head, sha)

  assert.match(manual.calls[0], /^pr view 42 --repo owner\/repo --json /u)

  for (const input of ['', '0', '42; echo injected', '$(id)', '1234567890']) {
    const rejected = await runStep(script, { ...base, EVENT_NAME: 'workflow_dispatch', INPUT_PR: input })

    assert.equal(rejected.status, 1, input)

    assert.deepEqual(rejected.calls, [], input)
  }
})

test('readiness treats "not ready" as a failure only for manual requests', () => {
  const doctor = stepScript(readiness, 'Check readiness')

  assert.match(doctor, /quality release doctor --pr "\$PR" --format json/u)

  assert.match(doctor, /quality ci diagnose --pr "\$PR" --format json/u)

  assert.ok(doctor.includes('if [[ "$current" != "$HEAD_SHA" ]]'))
  // Exit 1 means "not ready"; any other failure is a tool error.
  assert.match(doctor, /if \[\[ "\$status" -gt 1 \]\]/u)

  assert.match(
    readiness,
    /- name: Require readiness for manual requests\n\s+if: github\.event_name == 'workflow_dispatch' && [^\n]*steps\.doctor\.outputs\.ready != 'true'/u
  )
})

test('continuous validation follows the open release branch', async () => {
  // Action pins carry their own "# vN" comments, so only release branch names are checked.
  assert.doesNotMatch(validation, /release\/v\d/u)

  assert.doesNotMatch(readiness, /release\/v\d/u)

  assert.match(validation, /push:\n\s+branches: \["release\/v\*"\]/u)

  assert.doesNotMatch(validation, /: write\b/u)

  assert.doesNotMatch(validation, /^env:\n\s+RELEASE_BRANCH:/mu)

  // Push runs on different release branches never share a queue with each other or with full runs.
  assert.match(validation, /format\('push-\{0\}', github\.ref_name\)/u)

  const script = stepScript(validation, 'Choose the release branch')
  const base = { REPOSITORY: 'owner/repo' }
  const scheduled = refs => runStep(script, { ...base, EVENT_NAME: 'schedule' }, { output: refs })

  const newest = await scheduled(
    [
      'refs/heads/release/v7.9.0',
      'refs/heads/release/v7.10.0',
      'refs/heads/release/v7.10.0-notes',
      'refs/heads/release/v10.0.0-rc'
    ].join('\n')
  )

  assert.equal(newest.status, 0, newest.stderr)

  assert.equal(newest.outputs.branch, 'release/v7.10.0')

  assert.equal(newest.environment.RELEASE_BRANCH, 'release/v7.10.0')

  assert.match(newest.stdout, /::warning::Several release branches are open \(release\/v7\.9\.0 release\/v7\.10\.0 \)/u)

  assert.deepEqual(newest.calls, ['api --paginate repos/owner/repo/git/matching-refs/heads/release/v --jq .[].ref'])

  const single = await scheduled('refs/heads/release/v8.1.0')

  assert.equal(single.outputs.branch, 'release/v8.1.0')

  assert.doesNotMatch(single.stdout, /::warning::/u)

  for (const refs of ['', 'refs/heads/release/v8-notes']) {
    const none = await scheduled(refs)

    assert.equal(none.status, 0, none.stderr)

    assert.equal(none.outputs.skip, 'true')

    assert.equal(none.environment.RELEASE_BRANCH, undefined)
  }

  const pushed = await runStep(script, { ...base, EVENT_NAME: 'push', PUSH_BRANCH: 'release/v8.0.0' })

  assert.equal(pushed.outputs.branch, 'release/v8.0.0')

  assert.deepEqual(pushed.calls, [])

  assert.equal(
    (await runStep(script, { ...base, EVENT_NAME: 'push', PUSH_BRANCH: 'release/v8-notes' })).outputs.skip,
    'true'
  )

  const manual = await runStep(script, { ...base, EVENT_NAME: 'workflow_dispatch', INPUT_BRANCH: 'release/v8.0.0' })

  assert.equal(manual.outputs.branch, 'release/v8.0.0')

  assert.deepEqual(manual.calls, ['api repos/owner/repo/branches/release%2Fv8.0.0 --silent'])

  const gone = await runStep(
    script,
    { ...base, EVENT_NAME: 'workflow_dispatch', INPUT_BRANCH: 'release/v8.0.0' },
    { error: 'gh: Not Found (HTTP 404)' }
  )

  assert.equal(gone.status, 0, gone.stderr)

  assert.equal(gone.outputs.skip, 'true')

  const unavailable = await runStep(
    script,
    { ...base, EVENT_NAME: 'workflow_dispatch', INPUT_BRANCH: 'release/v8.0.0' },
    { error: 'gh: Server Error (HTTP 502)' }
  )

  assert.equal(unavailable.status, 1)

  for (const input of ['main', 'release/v8.0.0; id', 'release/v8.0.0\nmain', '../release/v8.0.0']) {
    const rejected = await runStep(script, { ...base, EVENT_NAME: 'workflow_dispatch', INPUT_BRANCH: input })

    assert.equal(rejected.status, 1, input)

    assert.deepEqual(rejected.calls, [], input)
  }
})

test('continuous validation runs these pilot regressions', () => {
  assert.ok(graph.nodes['ci-contract-tests'].args.includes('scripts/quality-pilots.test.mjs'))

  assert.ok(graph.global_inputs.includes('.github/workflows/continuous-validation.yml'))

  // Editing the readiness workflow or policy reruns these tests without rebuilding the docs.
  for (const input of ['.github/', 'scripts/', 'quality-readiness.json', 'quality-validation.json']) {
    assert.ok(graph.nodes['ci-contract-tests'].inputs.includes(input) || graph.global_inputs.includes(input), input)
  }
})

test('every conditional CI job has a trusted local reproduction command', async () => {
  const { jobs } = JSON.parse(await read('scripts/incremental-ci.json'))
  const lanes = JSON.parse(await read('scripts/ci-retries.json'))
  const names = Object.values(jobs)
    .filter(job => !job.steps)
    .flatMap(job => (job.lanes ? Object.values(job.lanes).map(lane => lane.name) : [job.name]))
  assert.deepEqual(lanes.map(lane => lane.name).sort(), names.sort())
  for (const { rerun } of lanes) {
    assert.equal(rerun[0], 'bash')
    assert.match(rerun[1], /^scripts\/pre-push-[a-z-]+\.sh$/u)
    assert.ok(rerun.length === 2 || (rerun.length === 3 && /^[a-z0-9-]+$/u.test(rerun[2])))
    const source = await read(rerun[1])
    if (rerun[2]) assert.ok(source.includes(rerun[2]), rerun[2])
  }
})

test('readiness keeps the pinned gate and reports only trusted commands for failed lanes', async () => {
  const doctor = stepScript(readiness, 'Check readiness')
  const summary = stepScript(readiness, 'Write summary')
  const fixture = `
    mkdir -p "$RUNNER_TEMP/scripts"
    cp quality-readiness.json "$RUNNER_TEMP/"
    cp scripts/ci-retries.json "$RUNNER_TEMP/scripts/"
    cd "$RUNNER_TEMP"
    printf '%s\\n' "$VERSION" > .quality-version
    quality() {
      if [[ "$1" == release ]]; then
        [[ "$*" == 'release doctor --pr 42 --format json' ]] || return 2
        echo '{}'
      else
        [[ "$*" == 'ci diagnose --pr 42 --format json --policy '* ]] || return 2
        cp "$8" selected.json
        echo '{"workflows":{".github/workflows/ci.yml":{"diagnosis":{"upstream":[{"name":"Browser interaction contracts (motion)","reproduce":["untrusted"]},{"name":"evil"},{"name":"Accessibility checks (2/2)"}]}}}}'
      fi
      return 1
    }
  `
  for (const version of ['5.1.0', '5.4.0']) {
    const result = await runStep(
      [fixture, doctor, summary, 'cat selected.json', 'cat "$GITHUB_STEP_SUMMARY" >&2'].join('\n'),
      { VERSION: version, GITHUB_REPOSITORY: 'owner/repo', PR: '42', HEAD_SHA: sha },
      { output: sha }
    )
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.outputs.ready, 'false')
    const selected = JSON.parse(result.stdout.slice(result.stdout.indexOf('[')))
    const jobs = selected.find(entry => entry.workflow.name === 'CI').jobs
    const gate = jobs.find(job => job.name === 'Build and validate (22.x)')
    const motion = 'Browser interaction contracts (motion)'
    assert.equal(gate.needs.includes(motion), version === '5.4.0')
    if (version === '5.1.0') assert.deepEqual(selected, policies)
    else {
      const lane = jobs.find(job => job.name === motion)
      assert.equal(lane.required, false)
      assert.deepEqual(lane.rerun, ['bash', 'scripts/pre-push-web.sh', 'motion'])
    }
    const advice = result.stderr.split('<details>')[0]
    assert.match(advice, /bash scripts\/pre-push-web\.sh motion/u)
    assert.match(advice, /bash scripts\/pre-push-web\.sh accessibility-2/u)
    assert.doesNotMatch(advice, /untrusted|evil|accessibility-1/u)
  }
})

const performanceNodes = ['docs-build', 'docs-performance', 'dots-build', 'dots-performance']

test('mobile workflows cover the workspace dependencies of each site', async () => {
  const workflow = await read('.github/workflows/docs-performance.yml')
  const policy = JSON.parse(await read('scripts/incremental-performance.json'))
  for (const site of ['docs', 'dots']) {
    const inputs = graph.nodes[`${site}-build`].inputs
    const paths = policy.jobs.budgets.lanes[site].paths
    // The docs build also embeds the native playground, which builds the React Native package.
    const projects = site === 'docs' ? ['apps/docs', 'apps/playground-react-native'] : ['apps/dots']
    for (const project of projects) {
      const manifest = JSON.parse(await read(`${project}/package.json`))
      for (const [name, version] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
        if (!version.startsWith('workspace:')) continue
        const slug = name.replace(/^@santi020k\/lumen-?/u, '') || 'lumen'
        const root = slug === 'playground-react-native' ? `apps/${slug}` : `packages/${slug}`
        assert.ok(inputs.includes(`${root}/`), `${site} build misses ${name}`)
        assert.ok(workflow.includes(`- "${root}/**"`), `PR trigger misses ${name}`)
        assert.ok(paths.includes(`${root}/**`) || policy.shared.includes(`${root.split('/')[0]}/**`), name)
      }
    }
  }
})

test('only a matching PR performance run covers this release push', async () => {
  const step = stepScript(validation, 'Locate PR performance run')
  const env = { GITHUB_SHA: sha, GITHUB_REPOSITORY: 'owner/project', RELEASE_BRANCH: 'release/v1.2.3' }
  const run = {
    head_sha: sha,
    head_repository: { full_name: env.GITHUB_REPOSITORY },
    head_branch: env.RELEASE_BRANCH,
    event: 'pull_request',
    status: 'in_progress'
  }
  for (const [runs, expected] of [
    [[run], 'true'],
    [[{ ...run, status: 'completed', conclusion: 'failure' }], 'true'],
    [[], 'false'],
    [[{ ...run, event: 'workflow_dispatch' }], 'false'],
    [[{ ...run, head_sha: otherSha }], 'false'],
    [[{ ...run, status: 'completed', conclusion: 'cancelled' }], 'false'],
    [[{ ...run, head_branch: 'other' }], 'false'],
    [[{ ...run, head_repository: { full_name: 'fork/project' } }], 'false']
  ]) {
    const result = await runStep(step, env, { output: JSON.stringify({ workflow_runs: runs }) })
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.outputs.covered, expected)
  }
  const failed = await runStep(step, env, { error: 'unavailable' })
  assert.equal(failed.outputs.covered, 'false')
})

test('push validation leaves matching audits to the PR and retains the other measurements', async () => {
  const step = stepScript(validation, 'Validate')
  assert.match(step, /if \[\[ "\$GITHUB_EVENT_NAME" == push && "\$PR_MOBILE" == true \]\]; then/u)
  assert.ok(
    step.includes(
      'del(.nodes["docs-build"], .nodes["docs-performance"], .nodes["dots-build"], .nodes["dots-performance"])'
    )
  )
  assert.ok(step.includes('--config "$config"'))
  assert.deepEqual(graph.nodes['docs-performance'].depends_on, ['docs-build'])
  assert.deepEqual(graph.nodes['dots-performance'].depends_on, ['dots-build'])

  // The nightly graph runs the exact required audit commands, unchanged and with no diagnostic flags.
  const { scripts } = JSON.parse(await read('package.json'))
  assert.deepEqual(graph.nodes['docs-performance'].args, ['run', 'check:docs-performance'])
  assert.deepEqual(graph.nodes['dots-performance'].args, ['run', 'check:dots-performance'])
  assert.equal(scripts['check:dots-performance'], 'node scripts/check-docs-performance.mjs --dots')
  assert.deepEqual(graph.nodes['dots-build'].args, [
    'exec',
    'turbo',
    'run',
    'build',
    '--filter=@santi020k/lumen-dots-site'
  ])
  for (const input of [
    'apps/dots/',
    'packages/dots/',
    'scripts/check-docs-performance.mjs',
    'scripts/lib/docs-performance.mjs'
  ]) {
    assert.ok(graph.nodes['dots-build'].inputs.includes(input), input)
  }
  assert.ok(stepScript(validation, 'Choose scope').includes('if [[ "$EVENT_NAME" != push ]]; then repeat=2; fi'))
})

test('full validation keeps Docs and Dots Lighthouse reports apart', async () => {
  const step = stepScript(validation, 'Collect Lighthouse reports')
  const fixture = `
    OUT_DIR="$RUNNER_TEMP/out"
    mkdir -p "$RUNNER_TEMP/checkout/apps/docs/.astro/lighthouse/diagnostic" "$RUNNER_TEMP/checkout/apps/dots/.astro/lighthouse"
    cd "$RUNNER_TEMP/checkout"
    echo docs > apps/docs/.astro/lighthouse/home.json
    echo local > apps/docs/.astro/lighthouse/diagnostic/home.json
    echo dots > apps/dots/.astro/lighthouse/home.json
  `
  const result = await runStep(
    [fixture, step, 'cat "$OUT_DIR/lighthouse/docs/home.json" "$OUT_DIR/lighthouse/dots/home.json"'].join('\n'),
    {}
  )
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, 'docs\ndots\n')
})

test('push validation keeps its reduced graph inside the checkout and removes it afterwards', async () => {
  const step = stepScript(validation, 'Validate')
  // History and artifacts stay under the runner temp folder for every event.
  assert.ok(step.includes('--history "$OUT_DIR/history.json"'))
  assert.ok(step.includes('> "$OUT_DIR/validate.json"'))
  const fixture = `
    OUT_DIR="$RUNNER_TEMP/continuous-validation"
    mkdir -p "$RUNNER_TEMP/checkout" "$OUT_DIR"
    cp "$REPO/quality-validation.json" "$RUNNER_TEMP/checkout/"
    cd "$RUNNER_TEMP/checkout"
    quality() {
      local previous='' config=''
      for argument in "$@"; do
        if [[ "$previous" == --config ]]; then config="$argument"; fi
        previous="$argument"
      done
      [[ "$config" != /* && "$config" != *..* && -f "$config" ]] || return 3
      printf '%s\\n' "$config" > "$OUT_DIR/config"
      jq -c '.nodes | keys' "$config" > "$OUT_DIR/nodes"
      echo '{}'
    }
  `
  const after = 'cat "$OUT_DIR/config" "$OUT_DIR/nodes"; ls -A .cache 2>/dev/null || true'
  const run = (event, covered = 'true') =>
    runStep([fixture, `(\n${step}\n)`, after].join('\n'), {
      REPO: repositoryRoot,
      GITHUB_EVENT_NAME: event,
      PR_MOBILE: covered,
      MODE: event === 'push' ? 'affected' : 'full',
      BASE: event === 'push' ? sha : '',
      REPEAT: event === 'push' ? '1' : '2',
      ENVIRONMENT: 'linux-test'
    })
  const nodes = Object.keys(graph.nodes).sort()

  const pushed = await run('push')
  assert.equal(pushed.status, 0, pushed.stderr)
  const [config, kept, ...leftovers] = pushed.stdout.split('\n').filter(Boolean)
  assert.match(config, /^\.cache\/continuous-validation\.\w{6}\/quality-validation\.json$/u)
  assert.deepEqual(
    JSON.parse(kept),
    nodes.filter(node => !performanceNodes.includes(node))
  )
  assert.deepEqual(leftovers, [])

  for (const event of ['schedule', 'workflow_dispatch', 'push']) {
    const full = await run(event, event === 'push' ? 'false' : 'true')
    assert.equal(full.status, 0, full.stderr)
    const [fullConfig, fullNodes, ...rest] = full.stdout.split('\n').filter(Boolean)
    assert.equal(fullConfig, 'quality-validation.json')
    assert.deepEqual(JSON.parse(fullNodes), nodes)
    assert.deepEqual(rest, [])
  }
})

test('only a timing miss gets fresh samples and both must pass', async () => {
  for (const [expected, ...results] of [
    [true, 'pass'],
    [false, 'fail'],
    [true, 'timing', 'pass', 'pass'],
    [false, 'timing', 'timing'],
    [false, 'timing', 'fail'],
    [false, 'timing', 'pass', 'timing'],
    [false, 'timing', 'pass', 'fail']
  ]) {
    const attempts = []
    const passed = await confirmRouteTiming(async attempt => {
      attempts.push(attempt)
      return results[attempt - 1]
    })
    assert.equal(passed, expected)
    assert.deepEqual(
      attempts,
      results.map((_, index) => index + 1)
    )
  }
  await assert.rejects(
    confirmRouteTiming(async () => {
      throw new Error('Missing metric')
    }),
    /Missing metric/u
  )
})
