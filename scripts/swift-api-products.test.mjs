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
