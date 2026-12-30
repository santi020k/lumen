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

  assert.equal(groups.length, 2)

  const steps = groups[0].slice(prefix.length).split(' ')

  validateSteps(steps, scripts)

  assert.deepEqual(new Set(steps), reviewedParallelSteps)

  const index = chain.indexOf(groups[0])

  assert.equal(chain[index - 1], 'pnpm run test:validation-steps')

  assert.ok(index < chain.indexOf('pnpm run build'))

  for (const step of steps) assert.ok(!chain.includes(`pnpm run ${step}`))

  const generated = groups[1].slice(prefix.length).split(' ')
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
  assert.equal(chain.indexOf(groups[1]), chain.indexOf('node scripts/validation-source-checks.mjs') + 1)
  assert.ok(chain.indexOf(groups[1]) < chain.indexOf('pnpm run check:publish-dry-run'))
  for (const step of generated) assert.ok(!chain.includes(`pnpm run ${step}`))
})
