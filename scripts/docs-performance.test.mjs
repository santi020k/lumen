// cspell:words bootup
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import test from 'node:test'

import {
  calibrateCpuSlowdown,
  diagnosticRoutes,
  dotsLcpLimits,
  evaluateSample,
  formatMiss,
  githubBenchmarkIndex,
  lcpLimits,
  parseDiagnosticArgs,
  parsePerformanceArgs,
  readBenchmarkIndex,
  readCpuSlowdown,
  rerunCommand,
  standardCpuSlowdown,
  summarizeMainThread
} from './lib/docs-performance.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')
const read = path => readFile(resolve(repositoryRoot, path), 'utf8')

const passing = { accessibility: 1, bestPractices: 1, cls: 0, lcp: 900, performance: 1, seo: 1, tbt: 0 }

test('the required audit takes no arguments and keeps every route at the standard profile', () => {
  for (const [argv, limits] of [
    [[], lcpLimits],
    [['--dots'], dotsLcpLimits]
  ]) {
    const options = parsePerformanceArgs(argv)
    assert.equal(options.diagnostic, false)
    assert.equal(options.calibrate, false)
    assert.equal(options.cpuSlowdown, undefined)
    assert.deepEqual(options.routes, [...limits.keys()])
  }
  assert.equal(standardCpuSlowdown, 4)
})

test('the package scripts and PR workflow call the required audit without diagnostic flags', async () => {
  const { scripts } = JSON.parse(await read('package.json'))
  assert.equal(scripts['check:docs-performance'], 'node scripts/check-docs-performance.mjs')
  assert.equal(scripts['check:dots-performance'], 'node scripts/check-docs-performance.mjs --dots')
  for (const path of [
    '.github/workflows/docs-performance.yml',
    'quality-validation.json',
    'scripts/pre-push-performance.sh'
  ]) {
    assert.doesNotMatch(await read(path), /--(?:route|calibrate|cpu-slowdown|target-benchmark)/u, path)
  }
})

test('diagnostic arguments select known routes and one CPU profile', () => {
  const routes = parsePerformanceArgs(['--route=/docs/components/button', '--route=/docs/components/button'])
  assert.equal(routes.diagnostic, true)
  assert.deepEqual(routes.routes, ['/docs/components/button'])

  const calibrated = parsePerformanceArgs(['--dots', '--calibrate', '--target-benchmark=2400'])
  assert.equal(calibrated.diagnostic, true)
  assert.equal(calibrated.targetBenchmark, 2400)
  assert.deepEqual(calibrated.routes, [...dotsLcpLimits.keys()])

  assert.equal(parsePerformanceArgs(['--cpu-slowdown=7.25']).cpuSlowdown, 7.25)
  assert.equal(parsePerformanceArgs(['--', '--calibrate']).calibrate, true)

  for (const argv of [
    ['--route=/missing'],
    ['--dots', '--route=/docs/components/button'],
    ['--route=/;rm -rf'],
    ['--calibrate', '--cpu-slowdown=6'],
    ['--target-benchmark=2500'],
    ['--cpu-slowdown=0'],
    ['--cpu-slowdown=3.99'],
    ['--cpu-slowdown=40'],
    ['--cpu-slowdown=1e3'],
    ['--cpu-slowdown='],
    [`--cpu-slowdown=${'9'.repeat(10_000)}`],
    ['--target-benchmark=12', '--calibrate'],
    ['--quiet']
  ]) {
    assert.throws(() => parsePerformanceArgs(argv), undefined, argv.join(' '))
  }
})

test('CPU calibration scales the standard slowdown and preserves the standard minimum', () => {
  assert.equal(calibrateCpuSlowdown(githubBenchmarkIndex), 4)
  assert.equal(calibrateCpuSlowdown(4534), 7.25)
  assert.equal(calibrateCpuSlowdown(4534, 2000), 9.07)
  // A slower machine keeps the standard profile instead of easing it.
  assert.equal(calibrateCpuSlowdown(1200), 4)
  assert.equal(calibrateCpuSlowdown(1e9), 20)
  for (const value of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => calibrateCpuSlowdown(value))
    assert.throws(() => calibrateCpuSlowdown(3000, value))
  }
})

test('sample evaluation keeps the required budgets and names every miss with its target', () => {
  const route = '/docs/components/button'
  const lcpLimit = lcpLimits.get(route)
  assert.deepEqual(evaluateSample(passing, { route, lcpLimit }), { misses: [], stable: true, timely: true })

  // Boundaries are inclusive exactly as before.
  const edge = { ...passing, cls: 0.1, lcp: lcpLimit, performance: 0.9, tbt: 200 }
  assert.equal(evaluateSample(edge, { route, lcpLimit }).timely, true)

  const slow = evaluateSample({ ...passing, performance: 0.82, tbt: 303 }, { route, lcpLimit })
  assert.equal(slow.stable, true)
  assert.equal(slow.timely, false)
  assert.deepEqual(slow.misses.map(formatMiss), [
    'performance measured 0.82, target at least 0.9',
    'tbt measured 303 ms, target at most 200 ms'
  ])

  // Best practices count only on starter routes, which also need a 95 performance score.
  assert.equal(evaluateSample({ ...passing, bestPractices: 0.9 }, { route, lcpLimit }).stable, true)
  const starter = evaluateSample(
    { ...passing, bestPractices: 0.9, performance: 0.93 },
    { route: '/starters/astro/blog', lcpLimit: 1203 }
  )
  assert.equal(starter.stable, false)
  assert.deepEqual(
    starter.misses.map(miss => miss.metric),
    ['best-practices', 'performance']
  )

  const broken = evaluateSample({ ...passing, accessibility: 0.98, cls: 0.2, seo: 0.9 }, { route, lcpLimit })
  assert.equal(broken.stable, false)
  assert.deepEqual(
    broken.misses.map(miss => miss.metric),
    ['accessibility', 'seo', 'cls']
  )
})

test('report helpers read the benchmark, CPU profile and top main-thread costs defensively', () => {
  const report = {
    audits: {
      'bootup-time': {
        details: {
          items: [
            { scripting: 40, url: 'http://127.0.0.1:1/_astro/small.js' },
            { scripting: 180.4, url: 'http://127.0.0.1:1/_astro/button.js' },
            { scripting: 'bad', url: 'http://127.0.0.1:1/_astro/bad.js' }
          ]
        }
      },
      'long-tasks': {
        details: {
          items: [
            { duration: 90, url: 'http://127.0.0.1:1/_astro/a.js' },
            { duration: 210, url: '' },
            { duration: 120, url: `http://127.0.0.1:1/${'x'.repeat(200)}.js` },
            { duration: 60, url: 'not a url' }
          ]
        }
      }
    },
    configSettings: { throttling: { cpuSlowdownMultiplier: 7.25 } },
    environment: { benchmarkIndex: 2512.5 }
  }

  assert.equal(readBenchmarkIndex(report), 2512.5)
  assert.equal(readCpuSlowdown(report), 7.25)
  const { scriptCosts, longTasks } = summarizeMainThread(report)
  assert.deepEqual(scriptCosts, ['/_astro/button.js 180 ms', '/_astro/small.js 40 ms'])
  assert.equal(longTasks.length, 3)
  assert.equal(longTasks[0], 'unattributed 210 ms')
  assert.ok(longTasks[1].startsWith('…') && longTasks[1].length < 100)
  assert.equal(longTasks[2], '/_astro/a.js 90 ms')

  for (const empty of [undefined, null, {}, { audits: { 'long-tasks': { details: { items: 'x' } } } }]) {
    assert.equal(readBenchmarkIndex(empty), undefined)
    assert.equal(readCpuSlowdown(empty), undefined)
    assert.deepEqual(summarizeMainThread(empty), { scriptCosts: [], longTasks: [] })
  }
})

test('rerun commands repeat one known route with the same profile', () => {
  assert.equal(
    rerunCommand({ dots: false, route: '/starters/astro' }),
    'node scripts/check-docs-performance.mjs --route=/starters/astro'
  )
  assert.equal(
    rerunCommand({ calibrate: true, dots: true, route: '/', targetBenchmark: githubBenchmarkIndex }),
    'node scripts/check-docs-performance.mjs --dots --route=/ --calibrate'
  )
  assert.equal(
    rerunCommand({ calibrate: true, dots: false, route: '/', targetBenchmark: 2300 }),
    'node scripts/check-docs-performance.mjs --route=/ --calibrate --target-benchmark=2300'
  )
  assert.equal(
    rerunCommand({ cpuSlowdown: 6, dots: false, route: '/' }),
    'node scripts/check-docs-performance.mjs --route=/ --cpu-slowdown=6'
  )
  assert.throws(() => rerunCommand({ dots: true, route: '/starters/astro' }))

  // Every printed rerun parses back to the same diagnostic.
  const parsed = parsePerformanceArgs(
    rerunCommand({ calibrate: true, dots: false, route: '/starters/astro', targetBenchmark: 2300 }).split(' ').slice(2)
  )
  assert.deepEqual(parsed.routes, ['/starters/astro'])
  assert.equal(parsed.targetBenchmark, 2300)
})

test('the fast diagnosis covers the Button guide, Astro starter and Dots home with a calibrated CPU', () => {
  assert.deepEqual(diagnosticRoutes, { docs: ['/docs/components/button', '/starters/astro'], dots: ['/'] })
  for (const route of diagnosticRoutes.docs) assert.ok(lcpLimits.has(route), route)
  for (const route of diagnosticRoutes.dots) assert.ok(dotsLcpLimits.has(route), route)

  assert.deepEqual(parseDiagnosticArgs([]), [
    {
      args: ['--route=/docs/components/button', '--route=/starters/astro', '--calibrate'],
      build: false,
      site: 'docs'
    },
    { args: ['--dots', '--route=/', '--calibrate'], build: false, site: 'dots' }
  ])
  assert.deepEqual(
    parseDiagnosticArgs(['--site=dots', '--build', '--target-benchmark=2300']).map(run => [
      run.site,
      run.build,
      run.args
    ]),
    [['dots', true, ['--dots', '--route=/', '--calibrate', '--target-benchmark=2300']]]
  )
  assert.deepEqual(parseDiagnosticArgs(['--site=docs', '--cpu-slowdown=8'])[0].args.at(-1), '--cpu-slowdown=8')
  assert.deepEqual(parseDiagnosticArgs(['--site=docs', '--standard'])[0].args, [
    '--route=/docs/components/button',
    '--route=/starters/astro'
  ])

  for (const argv of [
    ['--site=web'],
    ['--standard', '--cpu-slowdown=8'],
    ['--cpu-slowdown=8', '--target-benchmark=2300'],
    ['--route=/'],
    ['--cpu-slowdown=99']
  ]) {
    assert.throws(() => parseDiagnosticArgs(argv), undefined, argv.join(' '))
  }
})
