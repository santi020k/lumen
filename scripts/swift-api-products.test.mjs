// cspell:words ARCHS
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  assertSwiftResourceBundles,
  createSwiftApiProducts,
  findSwiftModuleSearchPath,
  readSwiftApiProducts,
  shareSupportedSymbols,
  swiftApiBaselines
} from './swift-api-products.mjs'
import {
  createSwiftDestinationState,
  createXcodebuildArguments,
  planSwiftDestinationBuilds,
  runBounded,
  runCommand
} from './swift-destination-builds.mjs'

const deferred = () => {
  let finish
  const promise = new Promise(resolve => {
    finish = resolve
  })

  return { promise, resolve: finish }
}

const tick = () => new Promise(resolve => setImmediate(resolve))

test('destination builds share the CPU count without exceeding it', () => {
  assert.deepEqual(planSwiftDestinationBuilds({ cpuCount: 1, destinationCount: 4, requested: '' }), {
    concurrency: 1,
    jobsPerBuild: 1
  })

  assert.deepEqual(planSwiftDestinationBuilds({ cpuCount: 3, destinationCount: 4, requested: '' }), {
    concurrency: 2,
    jobsPerBuild: 1
  })

  assert.deepEqual(planSwiftDestinationBuilds({ cpuCount: 10, destinationCount: 4, requested: '' }), {
    concurrency: 2,
    jobsPerBuild: 5
  })

  assert.deepEqual(planSwiftDestinationBuilds({ cpuCount: 8, destinationCount: 4, requested: '8' }), {
    concurrency: 4,
    jobsPerBuild: 2
  })

  assert.deepEqual(planSwiftDestinationBuilds({ cpuCount: 2, destinationCount: 4, requested: '3' }), {
    concurrency: 2,
    jobsPerBuild: 1
  })

  for (const requested of ['0', '-1', '1.5', 'two']) {
    assert.throws(
      () => planSwiftDestinationBuilds({ cpuCount: 4, destinationCount: 4, requested }),
      /LUMEN_SWIFT_DESTINATION_JOBS/u
    )
  }
})

test('each destination writes its own SwiftPM state and keeps every build setting', () => {
  const platforms = ['iOS', 'tvOS', 'visionOS', 'watchOS']
  const states = platforms.map(platform => createSwiftDestinationState('/tmp/candidate', platform))

  for (const key of ['clonedSourcePackages', 'consumerDirectory', 'derivedData', 'packageCache']) {
    assert.equal(new Set(states.map(state => state[key])).size, platforms.length, key)
  }

  const [state] = states
  const arguments_ = createXcodebuildArguments({
    destination: 'generic/platform=iOS Simulator',
    jobs: 3,
    scheme: 'SwiftTaggedConsumer',
    state
  })
  const flagValue = flag => arguments_[arguments_.indexOf(flag) + 1]

  assert.equal(flagValue('-scheme'), 'SwiftTaggedConsumer')

  assert.equal(flagValue('-destination'), 'generic/platform=iOS Simulator')

  assert.equal(flagValue('-derivedDataPath'), state.derivedData)

  assert.equal(flagValue('-clonedSourcePackagesDirPath'), state.clonedSourcePackages)

  assert.equal(flagValue('-packageCachePath'), state.packageCache)

  assert.equal(flagValue('-jobs'), '3')

  for (const setting of ['ARCHS=arm64', 'ONLY_ACTIVE_ARCH=YES', 'CODE_SIGNING_ALLOWED=NO']) {
    assert.ok(arguments_.includes(setting), setting)
  }

  assert.equal(arguments_.at(-1), 'build')

  assert.throws(() => createXcodebuildArguments({ destination: 'x', jobs: 0, scheme: 'x', state }), /jobs/u)
})

test('bounded builds run every task within the limit and keep task order', async () => {
  let active = 0
  let peak = 0
  const gates = Array.from({ length: 5 }, deferred)
  const started = []
  const running = runBounded(
    gates.map((gate, index) => async () => {
      started.push(index)

      active += 1

      peak = Math.max(peak, active)

      try {
        return await gate.promise
      } finally {
        active -= 1
      }
    }),
    { concurrency: 2 }
  )

  await tick()

  assert.deepEqual(started, [0, 1])

  for (const [index, gate] of [...gates.entries()].reverse()) gate.resolve(`built ${index}`)

  assert.deepEqual(await running, ['built 0', 'built 1', 'built 2', 'built 3', 'built 4'])

  assert.deepEqual(
    started.toSorted((left, right) => left - right),
    [0, 1, 2, 3, 4]
  )

  assert.equal(peak, 2)

  await assert.rejects(runBounded([], { concurrency: 0 }), /concurrency/u)
})

test('a failed build stops new builds and settles only after active builds finish', async () => {
  const slow = deferred()
  const started = []
  let slowSignal
  let slowFinished = false
  let settled = false

  const running = runBounded(
    [
      async () => {
        started.push('fails')

        await tick()

        throw new Error('iOS build failed')
      },
      async signal => {
        started.push('slow')

        slowSignal = signal

        signal.addEventListener('abort', () => slow.resolve(), { once: true })

        await slow.promise

        // Cleanup must wait for a build that is still stopping.
        await tick()

        slowFinished = true

        const error = new Error('stopped')

        error.name = 'AbortError'

        throw error
      },
      async () => {
        started.push('never')
      }
    ],
    { concurrency: 2 }
  ).finally(() => {
    settled = true
  })

  await assert.rejects(running, /iOS build failed/u)

  assert.ok(settled)

  assert.ok(slowFinished)

  assert.ok(slowSignal.aborted)

  assert.deepEqual(started, ['fails', 'slow'])
})

test('independent failures are all reported', async () => {
  const both = deferred()

  await assert.rejects(
    runBounded(
      [
        async () => {
          await both.promise

          throw new Error('tvOS failed')
        },
        async () => {
          both.resolve()

          await both.promise

          throw new Error('watchOS failed')
        }
      ],
      { concurrency: 2 }
    ),
    error => error instanceof AggregateError && error.errors.length === 2
  )
})

test('commands report failures and stop when another build fails', async () => {
  const output = []
  const stderr = { write: chunk => output.push(chunk) }

  assert.equal(await runCommand(process.execPath, ['-e', 'process.stdout.write("ok")'], { stderr }), 'ok')

  await assert.rejects(
    runCommand(process.execPath, ['-e', 'console.error("broken"); process.exit(3)'], { stderr }),
    /failed with status 3/u
  )

  assert.match(output.join(''), /broken/u)

  await assert.rejects(runCommand(join(tmpdir(), 'lumen-missing-command'), [], { stderr }), /ENOENT/u)

  const controller = new AbortController()
  const exited = runCommand(process.execPath, ['-e', 'setTimeout(() => {}, 60_000)'], {
    signal: controller.signal,
    stderr
  })

  controller.abort(new Error('sibling failed'))

  await assert.rejects(exited, error => error.name === 'AbortError')

  await assert.rejects(
    runCommand(process.execPath, ['-e', ''], { signal: controller.signal, stderr }),
    error => error.name === 'AbortError'
  )
})

test('the tagged consumer requires exactly the three manifest-named resource bundles', () => {
  const products = mkdtempSync(join(tmpdir(), 'lumen-swift-bundles-'))

  try {
    for (const target of ['LumenFonts', 'LumenPhone']) mkdirSync(join(products, `LumenUI_${target}.bundle`))

    assert.throws(() => assertSwiftResourceBundles(products), /LumenIcons/u)

    const icons = join(products, 'LumenUI_LumenIcons.bundle')
    const checkoutName = join(products, 'lumen-swift_LumenIcons.bundle')

    mkdirSync(checkoutName)

    assert.throws(() => assertSwiftResourceBundles(products), /LumenIcons/u)

    rmSync(checkoutName, { recursive: true })

    writeFileSync(icons, 'wrong product type')

    assert.throws(() => assertSwiftResourceBundles(products), /directory/u)

    rmSync(icons)

    mkdirSync(icons)

    mkdirSync(join(products, 'LumenUI.swiftmodule'))

    assertSwiftResourceBundles(products)

    for (const target of ['LumenUI', 'LumenTokens', 'LumenWidgetUI']) {
      const unexpected = join(products, `LumenUI_${target}.bundle`)

      mkdirSync(unexpected)

      assert.throws(() => assertSwiftResourceBundles(products), /must bundle resources/u)

      rmSync(unexpected, { recursive: true })
    }
  } finally {
    rmSync(products, { recursive: true, force: true })
  }
})

test('finds both SwiftPM module files and Xcode module directories', () => {
  const root = mkdtempSync(join(tmpdir(), 'lumen-api-products-'))

  try {
    const swiftModules = join(root, 'swift', 'Modules')
    const xcodeProducts = join(root, 'xcode', 'Debug-iphonesimulator')

    mkdirSync(swiftModules, { recursive: true })

    mkdirSync(join(xcodeProducts, 'LumenUI.swiftmodule'), { recursive: true })

    writeFileSync(join(swiftModules, 'LumenUI.swiftmodule'), 'compiled module')

    assert.equal(findSwiftModuleSearchPath(join(root, 'swift'), 'LumenUI'), swiftModules)

    assert.equal(findSwiftModuleSearchPath(join(root, 'xcode'), 'LumenUI'), xcodeProducts)

    assert.throws(() => findSwiftModuleSearchPath(root, 'LumenUI'), /Expected one/u)

    assert.throws(() => findSwiftModuleSearchPath(root, 'LumenWidgetUI'), /Expected one/u)

    assert.throws(() => findSwiftModuleSearchPath(join(root, 'missing'), 'LumenUI'), /ENOENT/u)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('requires a complete products map for each module and rejects incomplete coverage', () => {
  const platforms = ['macOS', 'iOS', 'tvOS', 'visionOS', 'watchOS']
  const widgetPlatforms = ['macOS', 'iOS', 'watchOS']
  const products = Object.fromEntries(platforms.map(platform => [platform, `/consumer/${platform}`]))
  const widgetProducts = Object.fromEntries(widgetPlatforms.map(platform => [platform, `/widget/${platform}`]))
  const manifest = createSwiftApiProducts(products, widgetProducts)
  const appModules = ['LumenUI', 'LumenTokens', 'LumenIcons', 'LumenPhone', 'LumenFonts']

  assert.deepEqual(Object.keys(manifest).sort(), [...appModules, 'LumenWidgetUI'].sort())

  assert.equal(new Set(Object.values(swiftApiBaselines)).size, appModules.length + 1)

  for (const moduleName of appModules) {
    assert.deepEqual(readSwiftApiProducts(manifest, moduleName, platforms), products)

    assert.throws(() => readSwiftApiProducts({ ...manifest, [moduleName]: widgetProducts }, moduleName, platforms))
  }

  assert.deepEqual(readSwiftApiProducts(manifest, 'LumenWidgetUI', widgetPlatforms), widgetProducts)

  for (const invalid of [
    null,
    {},
    { LumenUI: widgetProducts },
    { LumenUI: { ...products, iOS: '' } },
    { LumenUI: { ...products, iOS: 123 } }
  ]) {
    assert.throws(() => readSwiftApiProducts(invalid, 'LumenUI', platforms))
  }

  assert.throws(() => readSwiftApiProducts(manifest, 'LumenWidgetUI', platforms), /every supported platform/u)
})

test('the catalog shares only identical supported symbols across every SDK', () => {
  const shared = { declaration: 'case search', precise: 'search' }
  const limited = { declaration: 'case star', precise: 'star' }
  const changed = { ...limited, availability: [{ domain: 'iOS', introduced: { major: 17 } }] }
  const legacy = { declaration: 'case old', precise: 'old' }
  const platforms = {
    macOS: { supported: [shared, limited, legacy], deprecated: [] },
    iOS: { supported: [shared, changed], deprecated: [legacy] },
    watchOS: { supported: [shared], deprecated: [] }
  }

  const compact = shareSupportedSymbols(platforms)

  assert.deepEqual(compact.sharedSupported, [shared])

  for (const [name, platform] of Object.entries(platforms)) {
    assert.deepEqual([...compact.sharedSupported, ...compact.platforms[name].supported], platform.supported)
    assert.deepEqual(compact.platforms[name].deprecated, platform.deprecated)
  }
})

test('the API command rejects incomplete products and cannot update baselines from supplied products', () => {
  const root = mkdtempSync(join(tmpdir(), 'lumen-api-manifest-'))
  const manifest = join(root, 'products.json')
  const command = new URL('./check-swift-api-baseline.mjs', import.meta.url).pathname

  try {
    writeFileSync(manifest, JSON.stringify({ LumenUI: { macOS: root } }))

    const incomplete = spawnSync(process.execPath, [command, '--products-manifest', manifest], { encoding: 'utf8' })
    const update = spawnSync(process.execPath, [command, '--products-manifest', manifest, '--update'], {
      encoding: 'utf8'
    })
    const missing = spawnSync(process.execPath, [command, '--products-manifest'], { encoding: 'utf8' })

    assert.equal(incomplete.status, 1)

    assert.match(incomplete.stderr, /products must cover every supported platform/u)

    assert.equal(update.status, 1)

    assert.match(update.stderr, /Baseline updates must build the repository sources/u)

    assert.equal(missing.status, 1)

    assert.match(missing.stderr, /requires a path/u)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
