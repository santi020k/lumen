import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'

import { resolveConcurrency, runSteps, validateSteps } from './run-validation-steps.mjs'
import { sourceChecks } from './validation-source-checks.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')
const { scripts } = JSON.parse(await readFile(resolve(repositoryRoot, 'package.json'), 'utf8'))

// Steps reviewed as writing nothing to the checkout and sharing no fixtures: `--check` generators,
// read-only checks and `node --test` suites whose fixtures live in their own temporary directories.
// Review a step before adding it here; a step that writes to the checkout must stay in the chain.
const reviewedParallelSteps = new Set([
  'check:compose-version',
  'check:native-playground-catalogs',
  'check:native-playground-structure',
  'check:package-majors',
  'check:phone-flags',
  'check:platform-fonts',
  'check:platform-graphics',
  'check:platform-icons',
  'check:platform-tokens',
  'check:playground-apple-release',
  'check:playground-eas-version',
  'check:playground-store-readiness',
  'check:react-native-peer-docs',
  'check:release-manifest',
  'check:swift-assets',
  'check:swift-phone-metadata',
  'check:swift-version',
  'check:world-map-data',
  'test:android-runtime-metrics',
  'test:android-runtime-report',
  'test:git-hooks',
  'test:native-api-exports',
  'test:native-playground-structure',
  'test:og-urls',
  'test:package-majors',
  'test:platform-icons',
  'test:platform-identifiers',
  'test:playground-apple-release',
  'test:playground-eas-version',
  'test:react-native-import-fixtures',
  'test:react-native-peer-docs',
  'test:spacing-tokens',
  'test:swift-source-compatibility',
  'test:swift-version',
  'test:visual-baselines'
])

// Read-only checks of the built workspace. `--check` generators compare in memory, the native capture
// check never writes in `--check` mode, and the `node --test` suites keep fixtures in their own
// temporary directories. The MCP snapshot check must stay before `check:mcp-evaluation`, whose build
// regenerates the snapshot it compares.
const reviewedPostBuildSteps = new Set([
  'check:bundle-size',
  'check:compose-api-classification',
  'check:framework-contracts',
  'check:mcp-snapshot',
  'check:native-api-baseline',
  'check:native-captures',
  'check:native-contracts',
  'check:web-api-baseline',
  'check:wear-api-classification',
  'test:compose-api-classification',
  'test:web-api-baseline'
])

// Plugin and AI-efficiency checks that read sources and stage archives in temporary directories. They
// keep running after the MCP evaluation build, as before.
const reviewedPluginSteps = new Set(['check:plugin-package', 'test:plugin-package', 'test:ai-efficiency'])

// Package smokes that pack into their own temporary directories, install there and run no lifecycle
// scripts in the checkout. `check:mcp-package` rebuilds the MCP package and regenerates its snapshot,
// which the consumer smoke reads, so it stays alone after this group.
const reviewedPackageSmokeSteps = new Set(['check:consumer-packages', 'check:react-native-package'])

// The release gates that `scripts/check-release-workflows.test.mjs` requires in this order.
const orderedReleaseTests = [
  'pnpm run test:approved-release-revision',
  'pnpm run test:coordinated-release-revision',
  'pnpm run test:maven-release-artifacts',
  'pnpm run test:npm-release-provenance',
  'pnpm run test:published-package-family',
  'pnpm run test:release-workflows'
]

const result = (step, code, output = '') => ({ code, output, seconds: 0, step })

test('runs every step, even after a failure, and reports each result with its output', async () => {
  const written = []
  const results = await runSteps({
    concurrency: 2,
    run: async step => result(step, step === 'b' ? 1 : 0, `${step} output\n`),
    steps: ['a', 'b', 'c', 'd'],
    write: text => written.push(text)
  })

  assert.deepEqual(results.map(entry => entry.step).sort(), ['a', 'b', 'c', 'd'])

  assert.deepEqual(
    results.filter(entry => entry.code !== 0).map(entry => entry.step),
    ['b']
  )

  const log = written.join('')

  assert.match(log, /FAIL b \(0\.0s\)\nb output\n/u)

  for (const step of ['a', 'c', 'd'])
    assert.match(log, new RegExp(`ok   ${step} \\(0\\.0s\\)\\n${step} output\\n`, 'u'))
})

test('never runs more steps at once than the concurrency allows', async () => {
  let running = 0
  let peak = 0

  await runSteps({
    concurrency: 3,
    run: async step => {
      running += 1

      peak = Math.max(peak, running)

      await delay(5)

      running -= 1

      return result(step, 0)
    },
    steps: Array.from({ length: 10 }, (_, index) => `step-${index}`),
    write: () => undefined
  })

  assert.equal(peak, 3)
})

test('one at a time keeps the listed order', async () => {
  const started = []

  await runSteps({
    concurrency: 1,
    run: async step => {
      started.push(step)

      return result(step, 0)
    },
    steps: ['first', 'second', 'third'],
    write: () => undefined
  })

  assert.deepEqual(started, ['first', 'second', 'third'])
})

test('rejects unknown, repeated and missing steps before running anything', () => {
  assert.throws(() => validateSteps([], { a: 'x' }), /at least one/u)

  assert.throws(() => validateSteps(['missing'], { a: 'x' }), /no "missing" script/u)

  assert.throws(() => validateSteps(['a', 'a'], { a: 'x' }), /more than once/u)

  assert.throws(() => validateSteps(['constructor'], {}), /no "constructor" script/u)

  assert.doesNotThrow(() => validateSteps(['a'], { a: 'x' }))
})

test('accepts only a positive whole concurrency', () => {
  assert.equal(resolveConcurrency(undefined, 3), 3)

  assert.equal(resolveConcurrency('', 3), 3)

  assert.equal(resolveConcurrency('1', 3), 1)

  for (const value of ['0', '-1', '1.5', 'two', ' 2', '1000', '9'.repeat(10_000)])
    assert.throws(() => resolveConcurrency(value, 3), /whole number/u)
})

test('only the reviewed independent checks run together before and after the build', () => {
  const chain = scripts['validate:repo'].split(' && ')
  const prefix = 'node scripts/run-validation-steps.mjs '
  const groups = chain.filter(command => command.startsWith(prefix))

  assert.equal(groups.length, 5)

  const listed = groups.flatMap(group => group.slice(prefix.length).split(' '))

  assert.equal(new Set(listed).size, listed.length, 'a step runs in only one group')

  // Every barrier and publication check still runs exactly once, in the chain itself.
  for (const command of [
    'pnpm run build',
    'pnpm run check:release-contract',
    'pnpm run test:release-contract',
    'pnpm run check:mcp-evaluation',
    'node scripts/validation-source-checks.mjs',
    'pnpm run check:security',
    'pnpm run check:publish-dry-run',
    'pnpm run check:mcp-package',
    ...orderedReleaseTests
  ])
    assert.equal(chain.filter(entry => entry === command).length, 1, command)

  const steps = groups[0].slice(prefix.length).split(' ')

  validateSteps(steps, scripts)

  assert.deepEqual(new Set(steps), reviewedParallelSteps)

  const index = chain.indexOf(groups[0])

  assert.equal(chain[index - 1], 'pnpm run test:validation-steps')

  assert.ok(index < chain.indexOf('pnpm run build'))

  for (const step of steps) assert.ok(!chain.includes(`pnpm run ${step}`))

  // The read-only build checks follow the build and precede the ordered release gates.
  const postBuild = groups[1].slice(prefix.length).split(' ')
  const postBuildIndex = chain.indexOf(groups[1])

  validateSteps(postBuild, scripts)
  assert.deepEqual(new Set(postBuild), reviewedPostBuildSteps)
  assert.equal(chain[postBuildIndex - 1], 'pnpm run build')
  const releaseTestsStart = postBuildIndex + 1

  assert.deepEqual(chain.slice(releaseTestsStart, releaseTestsStart + orderedReleaseTests.length), orderedReleaseTests)
  assert.ok(postBuildIndex < chain.indexOf('pnpm run check:mcp-evaluation'))
  for (const step of postBuild) assert.ok(!chain.includes(`pnpm run ${step}`))

  // The plugin checks follow the MCP evaluation build and precede the source checks.
  const plugin = groups[2].slice(prefix.length).split(' ')
  const pluginIndex = chain.indexOf(groups[2])

  validateSteps(plugin, scripts)
  assert.deepEqual(new Set(plugin), reviewedPluginSteps)
  assert.equal(chain[pluginIndex - 1], 'pnpm run check:mcp-evaluation')
  assert.equal(chain[pluginIndex + 1], 'node scripts/validation-source-checks.mjs')
  for (const step of plugin) assert.ok(!chain.includes(`pnpm run ${step}`))

  const generated = groups[3].slice(prefix.length).split(' ')
  validateSteps(generated, scripts)
  assert.deepEqual(generated, [
    'check:registry',
    'check:dioxus-css',
    'check:dioxus-icons',
    'check:dioxus-fixtures',
    'check:dioxus-coverage',
    'check:dioxus-docs',
    'check:dioxus-version',
    'check:gpui-theme',
    'check:gpui-icons',
    'check:gpui-version'
  ])
  // The generated-source checks follow the source-check runner, which ends with Knip.
  assert.equal(sourceChecks.at(-1), 'lint:knip')
  assert.equal(chain.indexOf(groups[3]), chain.indexOf('node scripts/validation-source-checks.mjs') + 1)
  assert.equal(chain[chain.indexOf(groups[3]) + 1], 'pnpm run check:security')
  assert.equal(chain[chain.indexOf('pnpm run check:security') + 1], 'pnpm run check:publish-dry-run')
  for (const step of generated) assert.ok(!chain.includes(`pnpm run ${step}`))

  // The package smokes run only after a successful publish dry run, and the MCP package smoke ends the chain.
  const smokes = groups[4].slice(prefix.length).split(' ')
  const smokeIndex = chain.indexOf(groups[4])

  validateSteps(smokes, scripts)
  assert.deepEqual(new Set(smokes), reviewedPackageSmokeSteps)
  assert.equal(chain[smokeIndex - 1], 'pnpm run check:publish-dry-run')
  assert.equal(chain[smokeIndex + 1], 'pnpm run check:mcp-package')
  assert.equal(chain.at(-1), 'pnpm run check:mcp-package')
  for (const step of smokes) assert.ok(!chain.includes(`pnpm run ${step}`))
})
