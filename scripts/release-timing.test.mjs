import assert from 'node:assert/strict'
import test from 'node:test'

import {
  localPushLimitSeconds,
  main,
  parseArguments,
  publicationWorkflow,
  publishStep,
  readValidation,
  releaseLimitSeconds,
  retryLimitSeconds
} from './release-timing.mjs'

const head = 'a'.repeat(40)
const mergeHead = 'b'.repeat(40)
const base = Date.parse('2026-12-01T10:00:00Z')
const iso = seconds => new Date(base + seconds * 1000).toISOString().replace('.000Z', 'Z')

const pushReport = (overrides = {}) => ({
  duration_ms: 300_000,
  hook: 'pre-push',
  started_at_unix_ms: base,
  status: 'passed',
  steps: [{ status: 'passed' }, { status: 'passed' }],
  ...overrides
})

const ciRun = (id, from, to, overrides = {}) => ({
  conclusion: 'success',
  created_at: iso(from),
  event: 'pull_request',
  head_branch: 'perf/release-recovery',
  head_sha: head,
  id,
  name: 'CI',
  path: '.github/workflows/ci.yml',
  repository: { full_name: 'santi020k/lumen' },
  status: 'completed',
  updated_at: iso(to),
  ...overrides
})

const releaseRun = (id, from, to, overrides = {}) =>
  ciRun(id, from, to, {
    event: 'push',
    head_branch: 'main',
    head_sha: mergeHead,
    name: 'Release',
    path: '.github/workflows/release.yml',
    ...overrides
  })

const jobsResponse = (id, steps = [{ conclusion: 'success', name: publishStep, status: 'completed' }]) => ({
  jobs: [{ run_id: id, steps: [{ conclusion: 'success', name: 'Set up job' }, ...steps] }],
  total_count: 1
})

// Local fixtures only: the fake runner answers git and gh without touching the network or Git.
// Release runs without a jobs fixture report a successful publish step.
const fixtures = ({ push = pushReport(), validation, runs = {}, jobs = {} } = {}) => {
  const calls = []
  const files = { '/git/quality/local-ci/run-17-2.json': JSON.stringify(push) }
  if (validation)
    files[`/git/lumen/validation-times/${validation.started_at_unix_ms}.json`] = JSON.stringify(validation)
  return {
    calls,
    dependencies: {
      readFile: path => {
        if (!(path in files)) throw new Error(`missing fixture ${path}`)
        return files[path]
      },
      run: (command, args) => {
        calls.push([command, ...args])
        if (command === 'git') return `/git/${args[2]}\n`
        const [, id, jobsPath] =
          /^repos\/santi020k\/lumen\/actions\/runs\/(\d+)(\/jobs\?per_page=100)?$/.exec(args[1]) ?? []
        if (command !== 'gh' || !(id in runs)) throw new Error(`unexpected command ${command} ${args.join(' ')}`)
        const answer = jobsPath ? (jobs[id] ?? jobsResponse(Number(id))) : runs[id]
        return typeof answer === 'string' ? answer : JSON.stringify(answer)
      }
    }
  }
}

const report = (argv, setup) => JSON.parse(main([...argv, '--json'], fixtures(setup).dependencies))

const validationRecord = (offset = -600, duration = 500) => ({
  duration_ms: duration * 1000,
  head,
  started_at_unix_ms: base + offset * 1000
})

test('a complete release counts the whole wall time from validation through publication', () => {
  const validation = validationRecord()
  const result = report(
    ['--push', 'run-17-2', '--ci', '11', '--ci', '12', '--publish', '21', '--validation', String(base - 600_000)],
    {
      runs: {
        11: ciRun(11, 320, 1500),
        // Overlaps run 11; the overlap counts once.
        12: ciRun(12, 400, 1200),
        21: releaseRun(21, 2000, 3000)
      },
      validation
    }
  )
  assert.equal(result.state, 'complete')
  assert.equal(result.head, head)
  assert.equal(result.elapsedSeconds, 3600)
  assert.equal(result.met, true)
  assert.deepEqual(
    result.phases.map(item => [item.name, item.seconds]),
    [
      ['validation', 500],
      ['pre-push', 300],
      ['CI', 1180],
      ['publication workflows', 1000]
    ]
  )
  // Per-run durations come from each run's own timestamps, with each run's revision.
  assert.deepEqual(
    result.phases.flatMap(item => item.runs.map(run => [run.label, run.seconds, run.head])),
    [
      [`validation ${base - 600_000}`, 500, head],
      ['pre-push run-17-2', 300, undefined],
      ['CI #11', 1180, head],
      ['CI #12', 800, head],
      ['Release #21', 1000, mergeHead]
    ]
  )
  assert.equal(result.publicationHead, mergeHead)
})

test('the text report shows each workflow duration on one line', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--publish', '21', '--validation', String(base - 600_000)]
  const setup = {
    runs: { 11: ciRun(11, 320, 1500, { name: 'CI\nlint' }), 21: releaseRun(21, 2000, 3000) },
    validation: validationRecord()
  }
  const text = main(argv, fixtures(setup).dependencies)
  assert.match(text, /CI lint #11: 0h 19m 40s \(success\)/)
  assert.match(text, /Release #21: 0h 16m 40s \(success\)/)
})

test('a duration just under the limit never displays as the limit', () => {
  // The push starts half a second past a whole second, so the elapsed time is 7199.5 s.
  const start = base + 500
  const argv = ['--push', 'run-17-2', '--ci', '11', '--publish', '21', '--validation', String(start)]
  const setup = {
    push: pushReport({ started_at_unix_ms: start }),
    runs: { 11: ciRun(11, 320, 1500), 21: releaseRun(21, 2000, releaseLimitSeconds) },
    validation: { ...validationRecord(0, 100), started_at_unix_ms: start }
  }
  const result = report(argv, setup)
  assert.equal(result.elapsedSeconds, releaseLimitSeconds - 0.5)
  assert.equal(result.met, true)
  const text = main(argv, fixtures(setup).dependencies)
  assert.match(text, /elapsed through publication workflows: 1h 59m 59s/)
  assert.match(text, /: met \(complete\)/)
})

test('a successful Release run counts only when its publish step succeeded', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--publish', '21', '--validation', String(base - 600_000)]
  const setup = jobs => ({
    jobs: { 21: jobs },
    runs: { 11: ciRun(11, 320, 1500), 21: releaseRun(21, 2000, 3000) },
    validation: validationRecord()
  })
  for (const [jobs, reason] of [
    [jobsResponse(21, []), `no "${publishStep}" step`],
    [
      jobsResponse(21, [{ conclusion: 'skipped', name: publishStep, status: 'completed' }]),
      `"${publishStep}" was skipped`
    ],
    [
      jobsResponse(21, [{ conclusion: 'failure', name: publishStep, status: 'completed' }]),
      `"${publishStep}" did not succeed`
    ]
  ]) {
    const result = report(argv, setup(jobs))
    assert.equal(result.state, 'failed')
    assert.equal(result.met, false)
    assert.equal(result.phases.at(-1).runs[0].reason, reason)
    assert.match(
      main(argv, fixtures(setup(jobs)).dependencies),
      /Release #21: 0h 16m 40s \(failed: .+\)[\s\S]*: not met \(failed\)/
    )
  }
  assert.throws(() => report(argv, setup({ jobs: 'x' })), /jobs are malformed/)
  assert.throws(() => report(argv, setup({ ...jobsResponse(21), total_count: 101 })), /more jobs than one page/)
  assert.throws(() => report(argv, setup(jobsResponse(22))), /jobs from another run/)
  assert.throws(() => report(argv, setup('{not json')), /jobs is not valid JSON/)
})

test('only successful Release runs read their jobs', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--publish', '21', '--publish', '31']
  const { calls, dependencies } = fixtures({
    runs: {
      11: ciRun(11, 320, 1500),
      21: releaseRun(21, 2000, 3000, { conclusion: 'failure' }),
      31: releaseRun(31, 2000, 3000, { head_branch: 'gpui-v7.2.0', path: '.github/workflows/publish-gpui.yml' })
    }
  })
  main(argv, dependencies)
  assert.equal(
    calls.some(call => call.at(-1).includes('/jobs')),
    false
  )
})

test('the release limit is strict', () => {
  const runs = { 11: ciRun(11, 320, 1500), 21: releaseRun(21, 2000, releaseLimitSeconds) }
  const argv = ['--push', 'run-17-2', '--ci', '11', '--publish', '21', '--validation', String(base)]
  const exact = report(argv, { runs, validation: validationRecord(0, 100) })
  assert.equal(exact.elapsedSeconds, releaseLimitSeconds)
  assert.equal(exact.met, false)
  runs[21] = releaseRun(21, 2000, releaseLimitSeconds - 1)
  assert.equal(report(argv, { runs, validation: validationRecord(0, 100) }).met, true)
})

test('a retry is measured from pre-push through CI against the shorter limit', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--retry']
  const under = report(argv, { runs: { 11: ciRun(11, 320, retryLimitSeconds - 1) } })
  assert.equal(under.state, 'complete')
  assert.equal(under.met, true)
  assert.equal(under.through, 'CI')
  const exact = report(argv, { runs: { 11: ciRun(11, 320, retryLimitSeconds) } })
  assert.equal(exact.met, false)
  assert.throws(() => parseArguments([...argv, '--publish', '21']), /omit --publish/)
})

test('a release without validation or publication is only a partial duration', () => {
  const result = report(['--push', 'run-17-2', '--ci', '11'], { runs: { 11: ciRun(11, 320, 600) } })
  assert.equal(result.state, 'partial')
  assert.deepEqual(result.missing, ['validation', 'publication'])
  assert.equal(result.met, false)
  const text = main(['--push', 'run-17-2', '--ci', '11'], fixtures({ runs: { 11: ciRun(11, 320, 600) } }).dependencies)
  assert.match(text, /partial duration through CI/)
  assert.match(text, /not release authorization/)
})

test('failed and pending runs never meet the target', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--retry']
  const failed = report(argv, { runs: { 11: ciRun(11, 320, 600, { conclusion: 'failure' }) } })
  assert.equal(failed.state, 'failed')
  assert.equal(failed.met, false)
  const pending = report(argv, { runs: { 11: ciRun(11, 320, 600, { status: 'in_progress', updated_at: 'x' }) } })
  assert.equal(pending.state, 'pending')
  assert.equal(pending.elapsedSeconds, undefined)
  assert.equal(pending.met, false)
  const text = main(argv, fixtures({ runs: { 11: ciRun(11, 320, 600, { status: 'queued' }) } }).dependencies)
  assert.match(text, /CI: pending/)
})

test('an incomplete or failing pre-push run never meets the target', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--retry']
  const runs = { 11: ciRun(11, 320, 600) }
  for (const push of [
    pushReport({ steps: [] }),
    pushReport({ steps: [{ status: 'passed' }, { status: 'failed' }] }),
    pushReport({ status: 'failed' }),
    pushReport({ steps: [{ status: 'running' }] })
  ])
    assert.equal(report(argv, { push, runs }).met, false)
  assert.throws(() => report(argv, { push: pushReport({ hook: 'manual' }), runs }), /not a pre-push run/)
  assert.throws(() => report(argv, { push: pushReport({ duration_ms: -1 }), runs }), /invalid duration/)
  assert.throws(() => report(argv, { push: pushReport({ steps: [{}] }), runs }), /malformed steps/)
})

test('CI runs must share one revision that matches validation', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--ci', '12', '--retry']
  assert.throws(
    () => report(argv, { runs: { 11: ciRun(11, 320, 600), 12: ciRun(12, 320, 600, { head_sha: 'c'.repeat(40) }) } }),
    /different revisions/
  )
  assert.throws(
    () =>
      report(['--push', 'run-17-2', '--ci', '11', '--validation', String(base - 600_000)], {
        runs: { 11: ciRun(11, 320, 600) },
        validation: { ...validationRecord(), head: 'c'.repeat(40) }
      }),
    /validation record tested another revision/
  )
  assert.throws(
    () =>
      report(['--push', 'run-17-2', '--ci', '11'], {
        push: pushReport({ head_sha: mergeHead }),
        runs: { 11: ciRun(11, 320, 600) }
      }),
    /pre-push report tested another revision/
  )
})

test('validation must finish before the push or run entirely inside it', () => {
  const argv = start => ['--push', 'run-17-2', '--ci', '11', '--validation', String(start)]
  const runs = { 11: ciRun(11, 320, 600) }
  for (const [offset, duration] of [
    [10, 200],
    [0, 300],
    [-600, 600]
  ]) {
    const allowed = validationRecord(offset, duration)
    assert.equal(report(argv(allowed.started_at_unix_ms), { runs, validation: allowed }).phases[0].name, 'validation')
  }
  for (const [offset, duration] of [
    [200, 200],
    [-60, 1000],
    [-60, 100],
    [400, 10]
  ]) {
    const crossing = validationRecord(offset, duration)
    assert.throws(
      () => report(argv(crossing.started_at_unix_ms), { runs, validation: crossing }),
      /crosses a pre-push boundary/,
      `${offset} ${duration}`
    )
  }
  assert.throws(() => readValidation(validationRecord(), String(base)), /does not match its start/)
  assert.throws(() => readValidation({ ...validationRecord(), head: 'HEAD' }, String(base - 600_000)), /invalid head/)
})

test('reversed boundaries are rejected', () => {
  const retry = ['--push', 'run-17-2', '--ci', '11', '--retry']
  assert.throws(() => report(retry, { runs: { 11: ciRun(11, -10, 600) } }), /CI starts before pre-push ends/)
  // The push ends at 300 s, so CI may not start inside it.
  assert.throws(() => report(retry, { runs: { 11: ciRun(11, 299, 600) } }), /CI starts before pre-push ends/)
  assert.throws(() => report(retry, { runs: { 11: ciRun(11, 600, 400) } }), /ends before it starts/)
  const argv = ['--push', 'run-17-2', '--ci', '11', '--ci', '12', '--publish', '21']
  assert.throws(
    () =>
      report(argv, { runs: { 11: ciRun(11, 320, 1500), 12: ciRun(12, 320, 1200), 21: releaseRun(21, 1400, 1600) } }),
    /Publication workflows start before CI ends/
  )
  assert.throws(
    () =>
      report(argv, {
        runs: {
          11: ciRun(11, 320, 1500, { status: 'in_progress' }),
          12: ciRun(12, 320, 1200),
          21: releaseRun(21, 1600, 1700)
        }
      }),
    /Publication workflows start before CI ends/
  )
})

test('GitHub timestamps rounded down to the second may share the push last second', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--retry']
  // The push ends at 300.75 s and CI was created during that second.
  const push = pushReport({ duration_ms: 300_750 })
  assert.equal(report(argv, { push, runs: { 11: ciRun(11, 300, 600) } }).state, 'complete')
  assert.throws(() => report(argv, { push, runs: { 11: ciRun(11, 299, 600) } }), /CI starts before pre-push ends/)
})

test('overlapping publication workflows share one revision that may differ from CI', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--publish', '21', '--publish', '31']
  const gpui = overrides =>
    releaseRun(31, 1600, 2600, {
      head_branch: 'gpui-v7.2.0',
      name: 'Publish GPUI',
      path: '.github/workflows/publish-gpui.yml',
      ...overrides
    })
  const result = report(argv, { runs: { 11: ciRun(11, 320, 1500), 21: releaseRun(21, 1500, 2000), 31: gpui() } })
  assert.equal(result.head, head)
  assert.equal(result.publicationHead, mergeHead)
  assert.deepEqual(
    result.phases.at(-1).runs.map(run => [run.label, run.seconds]),
    [
      ['Release #21', 500],
      ['Publish GPUI #31', 1000]
    ]
  )
  assert.equal(result.phases.at(-1).seconds, 1100)
  assert.throws(
    () =>
      report(argv, {
        runs: { 11: ciRun(11, 320, 1500), 21: releaseRun(21, 1500, 2000), 31: gpui({ head_sha: 'c'.repeat(40) }) }
      }),
    /publication workflows test different revisions/
  )
})

test('only Lumen publication workflows on main or a release tag count as publication', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--publish', '21']
  const publish = overrides => ({ runs: { 11: ciRun(11, 320, 600), 21: releaseRun(21, 700, 900, overrides) } })
  assert.throws(() => report(argv, publish({ path: '.github/workflows/ci.yml' })), /not a Lumen publication/)
  assert.throws(() => report(argv, publish({ head_branch: 'release/v7.2.0' })), /not a Lumen publication/)
  assert.throws(() => report(argv, publish({ event: 'pull_request' })), /not a Lumen publication/)
  assert.throws(
    () => report(argv, publish({ repository: { full_name: 'someone/lumen' } })),
    /not a santi020k\/lumen run/
  )
  assert.equal(
    report(argv, publish({ head_branch: 'dioxus-v7.2.0', path: '.github/workflows/publish-dioxus.yml' })).state,
    'partial'
  )
  assert.equal(
    publicationWorkflow({
      event: 'workflow_dispatch',
      head_branch: 'main',
      path: '.github/workflows/publish-gpui.yml'
    }),
    false
  )
  assert.equal(
    publicationWorkflow({ event: 'push', head_branch: 'gpui-v', path: '.github/workflows/publish-gpui.yml' }),
    false
  )
  assert.throws(
    () => report(['--push', 'run-17-2', '--ci', '21'], { runs: { 21: releaseRun(21, 700, 900) } }),
    /publication workflow, not CI/
  )
})

test('malformed input is rejected before any command runs', () => {
  for (const argv of [
    [],
    ['--push', 'run-17'],
    ['--push', 'run-17-2-3', '--ci', '1'],
    ['--push', 'run-x', '--ci', '1'],
    ['--push', '../run-1', '--ci', '1'],
    ['--push', 'run-1', '--ci', '0'],
    ['--push', 'run-1', '--ci', '-4'],
    ['--push', 'run-1', '--ci', '1e3'],
    ['--push', 'run-1', '--ci', '1', '--ci', '1'],
    ['--push', 'run-1', '--ci', '1', '--publish', '1'],
    ['--push', 'run-1', '--ci', '1', '--validation', 'soon'],
    ['--push', 'run-1', '--ci', '1', '--unknown'],
    ['--push', 'run-1', '--ci']
  ]) {
    const { calls, dependencies } = fixtures()
    assert.throws(() => main(argv, dependencies), undefined, argv.join(' '))
    assert.deepEqual(calls, [], argv.join(' '))
  }
})

test('malformed run responses are rejected', () => {
  const argv = ['--push', 'run-17-2', '--ci', '11', '--retry']
  assert.throws(
    () => report(argv, { runs: { 11: ciRun(11, 320, 600, { updated_at: '2026-02-30T10:00:00Z' }) } }),
    /updated_at/
  )
  assert.throws(
    () => report(argv, { runs: { 11: ciRun(11, 320, 600, { created_at: '2026-12-01 10:00' }) } }),
    /created_at/
  )
  assert.throws(
    () => report(argv, { runs: { 11: ciRun(11, 320, 600, { updated_at: '2026-13-45T99:00:00Z' }) } }),
    /updated_at/
  )
  assert.throws(() => report(argv, { runs: { 11: ciRun(12, 320, 600) } }), /another run ID/)
  assert.throws(() => report(argv, { runs: { 11: ciRun(11, 320, 600, { status: 'odd' }) } }), /unknown status/)
  assert.throws(() => report(argv, { runs: { 11: '{not json' } }), /not valid JSON/)
  assert.throws(() => report(argv, { push: 'nope', runs: { 11: ciRun(11, 320, 600) } }), /not an object/)
})

test('a local push is measured from its Quality report alone, without any GitHub request', () => {
  const { calls, dependencies } = fixtures({ push: pushReport({ head_sha: head }) })
  const result = JSON.parse(main(['--local', '--push', 'run-17-2', '--json'], dependencies))
  assert.deepEqual(calls, [['git', 'rev-parse', '--git-path', 'quality/local-ci/run-17-2.json']])
  assert.equal(result.mode, 'incremental local push')
  assert.equal(result.state, 'complete')
  assert.equal(result.head, head)
  assert.equal(result.elapsedSeconds, 300)
  assert.equal(result.limitSeconds, localPushLimitSeconds)
  assert.equal(result.met, true)
  assert.equal(result.through, 'pre-push')
  assert.deepEqual(result.missing, [])
  assert.deepEqual(
    result.phases.map(item => [item.name, item.seconds, item.state]),
    [['pre-push', 300, 'success']]
  )
  const text = main(['--push', 'run-17-2', '--local'], fixtures({ push: pushReport() }).dependencies)
  assert.match(text, /incremental local push timing for an unrecorded revision/)
  assert.match(text, /pre-push run-17-2: 0h 05m 00s \(success\)/)
  assert.match(text, /target under 600s: met \(complete\)/)
  assert.match(text, /Local pre-push timing only\. This is not release authorization\./)
})

test('the local push limit is strict and a just-under duration never displays as the limit', () => {
  const local = push => report(['--local', '--push', 'run-17-2'], { push })
  const exact = local(pushReport({ duration_ms: localPushLimitSeconds * 1000 }))
  assert.equal(exact.elapsedSeconds, localPushLimitSeconds)
  assert.equal(exact.met, false)
  const under = pushReport({ duration_ms: localPushLimitSeconds * 1000 - 500 })
  assert.equal(local(under).met, true)
  assert.match(
    main(['--local', '--push', 'run-17-2'], fixtures({ push: under }).dependencies),
    /pre-push: 0h 09m 59s[\s\S]*: met \(complete\)/
  )
  // The release and retry targets are unchanged by the local mode.
  assert.equal(releaseLimitSeconds, 7200)
  assert.equal(retryLimitSeconds, 900)
})

test('a failing or incomplete local push never meets the target', () => {
  for (const push of [
    pushReport({ duration_ms: 1000, steps: [] }),
    pushReport({ duration_ms: 1000, status: 'failed' }),
    pushReport({ duration_ms: 1000, steps: [{ status: 'passed' }, { status: 'skipped' }] })
  ]) {
    const result = report(['--local', '--push', 'run-17-2'], { push })
    assert.equal(result.state, 'failed')
    assert.equal(result.met, false)
  }
  assert.throws(() => report(['--local', '--push', 'run-17-2'], { push: pushReport({ hook: 'manual' }) }), /pre-push/)
})

test('local mode rejects every other source before any command runs', () => {
  for (const [argv, message] of [
    [['--local'], /--push is required/],
    [['--local', '--local', '--push', 'run-17-2'], /--local was given twice/],
    [['--local', '--push', 'run-17-2', '--ci', '11'], /omit --ci\./],
    [['--local', '--push', 'run-17-2', '--publish', '21'], /omit --publish\./],
    [['--local', '--push', 'run-17-2', '--validation', String(base)], /omit --validation\./],
    [['--local', '--push', 'run-17-2', '--retry'], /omit --retry\./],
    [
      ['--retry', '--local', '--push', 'run-17-2', '--ci', '11', '--validation', String(base)],
      /omit --ci, --validation, --retry\./
    ],
    [['--local', '--push', 'run-x'], /Invalid Quality run ID/]
  ]) {
    const { calls, dependencies } = fixtures()
    assert.throws(() => main(argv, dependencies), message, argv.join(' '))
    assert.deepEqual(calls, [], argv.join(' '))
  }
  // Without --local, a push alone still needs CI.
  assert.throws(() => parseArguments(['--push', 'run-17-2']), /At least one --ci run is required/)
})

const timedSteps = [
  { duration_ms: 40_000, name: 'lint', status: 'passed' },
  { duration_ms: 250_000, name: 'test', status: 'passed' },
  { duration_ms: 90_000, name: 'build\nall', status: 'passed' },
  // Overlaps the others; durations are shown per step and never summed.
  { duration_ms: 120_000, name: 'typecheck', status: 'passed' },
  { duration_ms: 999_000, status: 'passed' },
  { name: 'docs', status: 'passed' }
]

test('every mode lists the three slowest named pre-push steps without summing them', () => {
  const push = pushReport({ steps: timedSteps })
  const slowest = [
    { durationMs: 250_000, name: 'test', status: 'passed' },
    { durationMs: 120_000, name: 'typecheck', status: 'passed' },
    { durationMs: 90_000, name: 'build all', status: 'passed' }
  ]
  const runs = { 11: ciRun(11, 320, 600), 21: releaseRun(21, 700, 900) }
  for (const argv of [
    ['--local', '--push', 'run-17-2'],
    ['--push', 'run-17-2', '--ci', '11', '--retry'],
    ['--push', 'run-17-2', '--ci', '11', '--publish', '21']
  ]) {
    const result = report(argv, { push, runs })
    assert.deepEqual(result.pushSteps, { failed: [], slowest }, argv.join(' '))
    // Verdicts and phase durations are unchanged by the step details.
    assert.equal(result.phases.find(item => item.name === 'pre-push').seconds, 300)
    const text = main(argv, fixtures({ push, runs }).dependencies)
    assert.match(
      text,
      /slowest pre-push steps:\n {4}test: 0h 04m 10s \(passed\)\n {4}typecheck: 0h 02m 00s \(passed\)\n {4}build all: 0h 01m 30s \(passed\)\n/
    )
    assert.doesNotMatch(text, /failed pre-push steps|lint:|docs:/)
  }
  assert.equal(report(['--local', '--push', 'run-17-2'], { push }).met, true)
})

test('failed pre-push steps are listed with optional fields left absent', () => {
  const push = pushReport({
    status: 'failed',
    steps: [
      { duration_ms: 5000, name: 'lint', status: 'failed' },
      { name: 'test', status: 'skipped' },
      { duration_ms: -1, status: 'failed' },
      { duration_ms: 1000, name: 'format', status: 'passed' }
    ]
  })
  for (const argv of [
    ['--local', '--push', 'run-17-2'],
    ['--push', 'run-17-2', '--ci', '11', '--retry']
  ]) {
    const setup = { push, runs: { 11: ciRun(11, 320, 600) } }
    const result = report(argv, setup)
    assert.equal(result.state, 'failed')
    assert.equal(result.met, false)
    assert.deepEqual(result.pushSteps.failed, [
      { durationMs: 5000, name: 'lint', status: 'failed' },
      { name: 'test', status: 'skipped' },
      { status: 'failed' }
    ])
    assert.deepEqual(
      result.pushSteps.slowest.map(step => step.name),
      ['lint', 'format']
    )
    const text = main(argv, fixtures(setup).dependencies)
    assert.match(
      text,
      /failed pre-push steps:\n {4}lint: 0h 00m 05s \(failed\)\n {4}test: no duration \(skipped\)\n {4}unnamed step: no duration \(failed\)\n/
    )
    assert.match(text, /not met \(failed\)/)
  }
  // Reports without step names or durations still read, and say so.
  const bare = main(['--local', '--push', 'run-17-2'], fixtures().dependencies)
  assert.match(bare, /slowest pre-push steps: none recorded/)
  assert.deepEqual(report(['--local', '--push', 'run-17-2'], {}).pushSteps, { failed: [], slowest: [] })
})

test('the report reads retained local files and the explicit run IDs only', () => {
  const { calls, dependencies } = fixtures({ runs: { 11: ciRun(11, 320, 600) } })
  main(['--push', 'run-17-2', '--ci', '11', '--retry'], dependencies)
  assert.deepEqual(calls, [
    ['git', 'rev-parse', '--git-path', 'quality/local-ci/run-17-2.json'],
    ['gh', 'api', 'repos/santi020k/lumen/actions/runs/11']
  ])
  const release = fixtures({ runs: { 11: ciRun(11, 320, 600), 21: releaseRun(21, 700, 900) } })
  main(['--push', 'run-17-2', '--ci', '11', '--publish', '21'], release.dependencies)
  assert.deepEqual(release.calls.slice(-2), [
    ['gh', 'api', 'repos/santi020k/lumen/actions/runs/21'],
    ['gh', 'api', 'repos/santi020k/lumen/actions/runs/21/jobs?per_page=100']
  ])
})
