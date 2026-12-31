import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'

import {
  compareReports,
  fixtures,
  formatComparison,
  formatFixture,
  isLocalRequest,
  median,
  medianMetrics,
  memoryGrowth,
  minimumFrameIntervals,
  minimumLatencySamples,
  ProbeError,
  parseProbeArgs,
  percentile,
  readReport,
  sites,
  staticCandidates,
  summarizeFrames,
  summarizeLatencies
} from './lib/mobile-interactions.mjs'

/**
 * @param {number} count
 * @param {number} [step]
 */
const steadyFrames = (count, step = 16.7) => Array.from({ length: count }, (_, index) => index * step)

const memory = { usedHeapBytes: 1_000_000, nodes: 500, listeners: 40 }

const run = (overrides = {}) => ({
  opening: summarizeFrames(steadyFrames(30), 'opening'),
  scroll: summarizeFrames(steadyFrames(30), 'scroll'),
  latency: summarizeLatencies([20, 22, 24, 26, 28]),
  memory: memoryGrowth(memory, { usedHeapBytes: 1_102_400, nodes: 510, listeners: 40 }, 10),
  ...overrides
})

test('defaults measure both fixtures at the mobile profile', () => {
  const options = parseProbeArgs([])

  assert.deepEqual(
    options.fixtures.map(fixture => fixture.id),
    ['dots-home', 'button-guide']
  )

  assert.equal(options.runs, 3)
  assert.equal(options.cycles, 10)
  assert.equal(options.cpuSlowdown, 4)
  assert.equal(options.openingMs, 3000)
  assert.equal(options.json, false)
})

test('options select fixtures once and read every setting', () => {
  const options = parseProbeArgs([
    '--fixture=button-guide',
    '--fixture=button-guide',
    '--runs=5',
    '--cycles=20',
    '--cpu-slowdown=2.5',
    '--opening-ms=5000',
    '--output=after.json',
    '--baseline=before.json',
    '--json'
  ])

  assert.deepEqual(
    options.fixtures.map(fixture => fixture.id),
    ['button-guide']
  )

  assert.equal(options.runs, 5)
  assert.equal(options.cycles, 20)
  assert.equal(options.cpuSlowdown, 2.5)
  assert.equal(options.openingMs, 5000)
  assert.equal(options.output, 'after.json')
  assert.equal(options.baseline, 'before.json')
  assert.equal(options.json, true)
})

test('invalid options fail with the reason', () => {
  assert.throws(() => parseProbeArgs(['--fixture=home']), /Unknown fixture "home"/)
  assert.throws(() => parseProbeArgs(['--runs=0']), /--runs must be an integer from 1 to 20/)
  assert.throws(() => parseProbeArgs(['--runs=1.5']), /--runs must be an integer/)
  assert.throws(() => parseProbeArgs(['--cycles=2']), /--cycles must be an integer from 3 to 100/)
  assert.throws(() => parseProbeArgs(['--cpu-slowdown=']), /--cpu-slowdown must be a number/)
  assert.throws(() => parseProbeArgs(['--cpu-slowdown=fast']), /--cpu-slowdown must be a number/)
  assert.throws(() => parseProbeArgs(['--output=']), /Unknown option "--output="/)
  assert.throws(() => parseProbeArgs(['--verbose']), ProbeError)
})

test('fixtures cover the Dots home and Button guide with state-changing taps', () => {
  assert.deepEqual(
    fixtures.map(({ site, route }) => [site, route]),
    [
      ['dots', '/'],
      ['docs', '/docs/components/button']
    ]
  )

  for (const fixture of fixtures) {
    assert.ok(sites[fixture.site].build.startsWith('pnpm '), `${fixture.id} must say how to build its site`)
    assert.ok(fixture.scrollViewports >= 1)
    // Alternating between two different end states makes every measured tap change the page.
    assert.equal(fixture.interactions.length, 2)
    assert.notDeepEqual(fixture.interactions[0].expect, fixture.interactions[1].expect)

    for (const { expect } of fixture.interactions)
      assert.ok(expect.text !== undefined || (expect.attribute && expect.value !== undefined))
  }
})

test('percentile uses the nearest rank', () => {
  const values = Array.from({ length: 20 }, (_, index) => 20 - index)

  assert.equal(percentile(values, 50), 10)
  assert.equal(percentile(values, 95), 19)
  assert.equal(percentile(values, 100), 20)
  assert.equal(percentile(values, 0), 1)
  assert.equal(percentile([7], 95), 7)
  assert.equal(values[0], 20, 'percentile must not sort its input in place')
  assert.throws(() => percentile([], 95), /no samples/)
  assert.throws(() => percentile([1, Number.NaN], 95), /finite/)
})

test('frame summaries report interval percentiles and long frames', () => {
  const timestamps = steadyFrames(20)

  // One 100 ms stall and one 60 ms stall in an otherwise steady 60 Hz run.
  timestamps.push(timestamps.at(-1) + 100, timestamps.at(-1) + 160)

  assert.deepEqual(summarizeFrames(timestamps, 'opening'), {
    intervals: 21,
    p50Ms: 16.7,
    p95Ms: 60,
    maxMs: 100,
    longFrames: 2
  })
})

test('frame summaries reject too few or disordered samples', () => {
  assert.throws(
    () => summarizeFrames(steadyFrames(minimumFrameIntervals), 'dots-home opening'),
    new RegExp(
      `dots-home opening collected ${minimumFrameIntervals - 1} frame intervals, fewer than the ${minimumFrameIntervals}`
    )
  )
  assert.throws(() => summarizeFrames([], 'scroll'), /collected 0 frame intervals/)
  assert.doesNotThrow(() => summarizeFrames(steadyFrames(minimumFrameIntervals + 1), 'scroll'))
  assert.throws(() => summarizeFrames([...steadyFrames(12), 5], 'scroll'), /not in order/)
  assert.throws(() => summarizeFrames([0, Number.NaN, ...steadyFrames(12)], 'scroll'), /not in order/)
})

test('latency summaries need enough valid samples', () => {
  assert.deepEqual(summarizeLatencies([40, 10, 30, 20, 50, 100]), { samples: 6, p50Ms: 30, p95Ms: 100, maxMs: 100 })
  assert.throws(
    () => summarizeLatencies([10, 20]),
    new RegExp(`Recorded 2 interaction latencies, fewer than the ${minimumLatencySamples}`)
  )
  assert.throws(() => summarizeLatencies([10, 20, 30, 40, -1]), /not negative/)
})

test('memory growth reports bytes per cycle or why it is unavailable', () => {
  assert.deepEqual(memoryGrowth(memory, { usedHeapBytes: 1_204_800, nodes: 520, listeners: 38 }, 10), {
    available: true,
    unit: 'bytes',
    cycles: 10,
    heapGrowthBytes: 204_800,
    heapGrowthPerCycleBytes: 20_480,
    nodeGrowth: 20,
    listenerGrowth: -2
  })

  assert.deepEqual(memoryGrowth({ unavailable: 'no CDP' }, memory, 10), { available: false, reason: 'no CDP' })
  assert.deepEqual(memoryGrowth(memory, { unavailable: 'closed' }, 10), { available: false, reason: 'closed' })
  assert.equal(memoryGrowth(memory, { ...memory, nodes: Number.NaN }, 10).available, false)
})

test('medians skip unavailable memory and average even counts', () => {
  assert.equal(median([]), null)
  assert.equal(median([3, 1, 2]), 2)
  assert.equal(median([4, 1, 3, 2]), 2.5)

  const unavailable = run({ memory: memoryGrowth({ unavailable: 'no CDP' }, memory, 10) })
  const metrics = medianMetrics([run(), unavailable, run({ latency: summarizeLatencies([60, 60, 60, 60, 60]) })])

  assert.equal(metrics.latencyP95Ms, 28)
  assert.equal(metrics.heapGrowthBytes, 102_400)
  assert.equal(metrics.heapGrowthPerCycleBytes, 10_240)
  assert.equal(medianMetrics([unavailable]).heapGrowthBytes, null)
})

const report = (median, profile = { cpuSlowdown: 4, cycles: 10 }) => ({
  profile,
  fixtures: [{ id: 'button-guide', median }]
})

test('comparison lists deltas and warns about unequal profiles', () => {
  const comparison = compareReports(
    report({ latencyP95Ms: 40, scrollP95Ms: 20, heapGrowthBytes: 0, nodeGrowth: null }),
    {
      profile: { cpuSlowdown: 1, cycles: 10 },
      fixtures: [
        { id: 'button-guide', median: { latencyP95Ms: 50, scrollP95Ms: 18, heapGrowthBytes: 2048, nodeGrowth: 4 } },
        { id: 'dots-home', median: { latencyP95Ms: 30 } }
      ]
    }
  )

  assert.deepEqual(comparison.changes, [
    { fixture: 'button-guide', metric: 'latencyP95Ms', before: 40, after: 50, delta: 10, percent: 25 },
    { fixture: 'button-guide', metric: 'scrollP95Ms', before: 20, after: 18, delta: -2, percent: -10 },
    { fixture: 'button-guide', metric: 'heapGrowthBytes', before: 0, after: 2048, delta: 2048, percent: null }
  ])

  assert.deepEqual(comparison.warnings, [
    'Profile cpuSlowdown differs: 4 before, 1 now.',
    'The baseline has no dots-home fixture.'
  ])

  const text = formatComparison(comparison)

  assert.match(text, /button-guide latencyP95Ms: 40 -> 50 \(\+10, \+25%\)/)
  assert.match(text, /button-guide scrollP95Ms: 20 -> 18 \(-2, -10%\)/)
  assert.match(text, /WARN Profile cpuSlowdown differs/)
})

test('saved reports must be JSON with fixtures and a profile', () => {
  const saved = report({ latencyP95Ms: 40 })

  assert.deepEqual(readReport(JSON.stringify(saved)), saved)
  assert.throws(() => readReport('{'), /not valid JSON/)
  assert.throws(() => readReport('[]'), /not a mobile interaction report/)
  assert.throws(() => readReport(JSON.stringify({ profile: {}, fixtures: [{ id: 'x' }] })), /not a mobile interaction/)
})

test('the static server stays inside the build directory', () => {
  const directory = path.resolve('/tmp/site')

  assert.deepEqual(staticCandidates(directory, '/'), [path.join(directory, 'index.html')])
  assert.deepEqual(staticCandidates(directory, '/docs/components/button'), [
    path.join(directory, 'docs/components/button.html'),
    path.join(directory, 'docs/components/button/index.html')
  ])
  assert.deepEqual(staticCandidates(directory, '/_astro/app.js'), [path.join(directory, '_astro/app.js')])
  assert.deepEqual(staticCandidates(directory, '/../secret.txt'), [])
  assert.deepEqual(staticCandidates(directory, '/../etc'), [])
})

test('only the local origin and inline URLs are allowed', () => {
  const origin = 'http://127.0.0.1:4000'

  assert.equal(isLocalRequest('http://127.0.0.1:4000/_astro/app.js', origin), true)
  assert.equal(isLocalRequest('data:image/png;base64,AA==', origin), true)
  assert.equal(isLocalRequest('blob:http://127.0.0.1:4000/id', origin), true)
  assert.equal(isLocalRequest('http://127.0.0.1:4001/', origin), false)
  assert.equal(isLocalRequest('https://fonts.example.com/font.woff2', origin), false)
  assert.equal(isLocalRequest('not a url', origin), false)
})

test('the summary names units and explains missing memory', () => {
  const text = formatFixture({
    id: 'dots-home',
    route: '/',
    runs: [run({ memory: memoryGrowth({ unavailable: 'Chromium heap sampling failed: closed' }, memory, 10) })],
    median: medianMetrics([run({ memory: memoryGrowth({ unavailable: 'x' }, memory, 10) })]),
    blocked: ['https://example.com']
  })

  assert.match(text, /dots-home \/ \(median of 1 runs\)/)
  assert.match(text, /tap to paint {5}p50 24 ms, p95 28 ms, max 28 ms/)
  assert.match(text, /memory growth {4}unavailable: Chromium heap sampling failed: closed/)
  assert.match(text, /blocked external requests: https:\/\/example.com/)

  const available = formatFixture({
    id: 'button-guide',
    route: '/b',
    runs: [run()],
    median: medianMetrics([run()]),
    blocked: []
  })

  assert.match(available, /JS heap \+100 KiB over 10 cycles \(\+10 KiB per cycle\), DOM nodes 10, listeners 0/)
})
