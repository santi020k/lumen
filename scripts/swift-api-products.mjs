import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

// LumenTokens is built by LumenUI and re-exported by both the app and widget products.
export const swiftApiBaselines = {
  LumenUI: 'registry/swift-api-baseline.json',
  LumenTokens: 'registry/swift-tokens-api-baseline.json',
  LumenIcons: 'registry/swift-icons-api-baseline.json',
  LumenPhone: 'registry/swift-phone-api-baseline.json',
  LumenFonts: 'registry/swift-fonts-api-baseline.json',
  LumenWidgetUI: 'registry/swift-widget-api-baseline.json'
}

export const createSwiftApiProducts = (appProducts, widgetProducts) =>
  Object.fromEntries(
    Object.keys(swiftApiBaselines).map(name => [name, name === 'LumenWidgetUI' ? widgetProducts : appProducts])
  )

// SwiftPM uses Package.name for the bundle prefix, independently of the mirror URL.
// This consumer has no other dependencies. An exact list also keeps the foundations resource-free.
export const assertSwiftResourceBundles = products => {
  const bundles = readdirSync(products, { withFileTypes: true }).filter(entry => entry.name.endsWith('.bundle'))
  const names = bundles.map(entry => entry.name).sort()
  const expected = ['LumenUI_LumenFonts.bundle', 'LumenUI_LumenIcons.bundle', 'LumenUI_LumenPhone.bundle']

  assert.deepEqual(names, expected, 'Only LumenFonts, LumenIcons and LumenPhone must bundle resources')

  for (const bundle of bundles) assert.ok(bundle.isDirectory(), `Expected ${bundle.name} to be a directory`)
}

// Store the catalog once. A symbol can move here only when its full declaration, availability
// and supported classification match on every platform.
export const shareSupportedSymbols = platforms => {
  const [first, ...others] = Object.values(platforms)
  const supported = others.map(platform => new Set(platform.supported.map(symbol => JSON.stringify(symbol))))
  const sharedSupported = first.supported.filter(symbol => {
    const key = JSON.stringify(symbol)

    return supported.every(entries => entries.has(key))
  })
  const shared = new Set(sharedSupported.map(symbol => symbol.precise))

  return {
    sharedSupported,
    platforms: Object.fromEntries(
      Object.entries(platforms).map(([name, platform]) => [
        name,
        { ...platform, supported: platform.supported.filter(symbol => !shared.has(symbol.precise)) }
      ])
    )
  }
}

// Xcode emits a .swiftmodule directory; SwiftPM emits a file inside Modules.
export const findSwiftModuleSearchPath = (root, moduleName) => {
  const matches = []

  const visit = directory => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)

      if (entry.name === `${moduleName}.swiftmodule`) matches.push(path)
      else if (entry.isDirectory()) visit(path)
    }
  }

  visit(root)

  assert.equal(matches.length, 1, `Expected one ${moduleName}.swiftmodule in ${root}`)

  return dirname(matches[0])
}

export const readSwiftApiProducts = (manifest, moduleName, platforms) => {
  assert.ok(manifest && typeof manifest === 'object', 'Invalid Swift API products manifest')

  const products = manifest[moduleName]

  assert.ok(products && typeof products === 'object', `Missing ${moduleName} products`)

  assert.deepEqual(
    Object.keys(products).sort(),
    [...platforms].sort(),
    `${moduleName} products must cover every supported platform`
  )

  for (const platform of platforms) {
    assert.ok(
      typeof products[platform] === 'string' && products[platform].length > 0,
      `Missing ${platform} products path`
    )
  }

  return products
}
