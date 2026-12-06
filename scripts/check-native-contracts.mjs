import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'

const repositoryRoot = resolve(import.meta.dirname, '..')
const registryPath = join(repositoryRoot, 'registry', 'native-components.json')
const documentationPath = join(repositoryRoot, 'docs', 'native-components.md')
const registry = JSON.parse(await readFile(registryPath, 'utf8'))
const documentation = await readFile(documentationPath, 'utf8')
const adapterNames = ['reactNative', 'swiftUI', 'compose']
// Pilot adapters cover a declared subset of the catalog until they graduate.
const pilotAdapterNames = ['arkUI']
const allAdapterNames = [...adapterNames, ...pilotAdapterNames]
const supportedExtensions = new Set(['.ets', '.kt', '.swift', '.ts', '.tsx'])
const escapeRegExp = value => value.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')

const hasPublicSwiftSymbol = (source, symbol) => {
  const escapedSymbol = escapeRegExp(symbol)

  if (new RegExp(`public\\s+(?:class|enum|func|struct)\\s+${escapedSymbol}\\b`).test(source)) {
    return true
  }

  let extensionStart = source.indexOf('public extension ')

  while (extensionStart !== -1) {
    const bodyStart = source.indexOf('{', extensionStart)

    if (bodyStart === -1) return false

    let depth = 1
    let cursor = bodyStart + 1

    while (cursor < source.length && depth > 0) {
      if (source[cursor] === '{') depth += 1

      if (source[cursor] === '}') depth -= 1

      cursor += 1
    }

    const body = source.slice(bodyStart + 1, cursor - 1)

    if (new RegExp(`\\bfunc\\s+${escapedSymbol}\\b`).test(body)) return true

    extensionStart = source.indexOf('public extension ', cursor)
  }

  return false
}

const readSourceDirectory = async directory => {
  const entries = await readdir(directory, { withFileTypes: true })

  const contents = await Promise.all(
    entries.map(async entry => {
      const path = join(directory, entry.name)

      if (entry.isDirectory()) return readSourceDirectory(path)

      if (!supportedExtensions.has(extname(entry.name))) return ''

      return readFile(path, 'utf8')
    })
  )

  return contents.flat().join('\n')
}

assert.equal(registry.schemaVersion, 5, 'Unsupported native contract schema version')

assert.deepEqual(Object.keys(registry.adapters).sort(), [...allAdapterNames].sort())

for (const adapterName of allAdapterNames) {
  assert.equal(
    registry.adapters[adapterName].maturity,
    pilotAdapterNames.includes(adapterName) ? 'pilot' : undefined,
    `${adapterName} must declare pilot maturity only while it covers part of the catalog`
  )
}

assert.ok(Array.isArray(registry.components) && registry.components.length > 0)

assert.ok(Array.isArray(registry.platformComponents) && registry.platformComponents.length > 0)

const sourceByAdapter = Object.fromEntries(
  await Promise.all(
    allAdapterNames.map(async adapterName => {
      const adapter = registry.adapters[adapterName]

      assert.equal(typeof adapter.package, 'string')

      assert.equal(typeof adapter.sourceDirectory, 'string')

      return [
        adapterName,
        (
          await Promise.all(
            [adapter.sourceDirectory, ...(adapter.additionalSourceDirectories ?? [])].map(directory =>
              readSourceDirectory(join(repositoryRoot, directory))
            )
          )
        ).join('\n')
      ]
    })
  )
)

const reactNativePublicSource = (
  await Promise.all(
    (registry.adapters.reactNative.publicEntrypoints ?? ['index.ts']).map(entrypoint =>
      readFile(join(repositoryRoot, registry.adapters.reactNative.sourceDirectory, entrypoint), 'utf8')
    )
  )
).join('\n')

const arkUIPublicSource = await readFile(join(repositoryRoot, 'packages/arkui/Index.ets'), 'utf8')
const pilotCoverage = new Map(pilotAdapterNames.map(adapterName => [adapterName, 0]))
const ids = new Set()

for (const component of registry.components) {
  assert.equal(typeof component.id, 'string')

  assert.ok(!ids.has(component.id), `Duplicate native component id: ${component.id}`)

  ids.add(component.id)

  assert.ok(['shared', 'universal'].includes(component.tier), `Invalid tier for ${component.id}`)

  assert.ok(
    component.formFactor === undefined || component.formFactor === 'wearable',
    `Invalid form factor for ${component.id}`
  )

  assert.equal(typeof component.contract, 'string')

  assert.ok(component.contract.length > 0)

  assert.equal(typeof component.accessibility, 'string')

  assert.ok(component.accessibility.length > 0)

  const implementationEntries = Object.entries(component.symbols)

  assert.ok(implementationEntries.length > 0, `${component.id} must support at least one adapter`)

  const expectedAdapters = component.formFactor === 'wearable' ? ['compose', 'swiftUI'] : adapterNames

  assert.deepEqual(
    implementationEntries
      .map(([adapterName]) => adapterName)
      .filter(adapterName => !pilotAdapterNames.includes(adapterName))
      .sort(),
    [...expectedAdapters].sort(),
    component.formFactor === 'wearable'
      ? `${component.id} must support SwiftUI and Compose without adding wearable code to React Native`
      : `${component.id} must support every graduated native adapter`
  )

  assert.ok(
    component.formFactor !== 'wearable' ||
      implementationEntries.every(([adapterName]) => !pilotAdapterNames.includes(adapterName)),
    `${component.id} must not add wearable code to a pilot adapter`
  )

  for (const [adapterName, symbol] of implementationEntries) {
    assert.ok(allAdapterNames.includes(adapterName), `${component.id} uses an unknown adapter ${adapterName}`)

    const escapedSymbol = escapeRegExp(symbol)

    assert.equal(typeof symbol, 'string', `${component.id} is missing ${adapterName} symbol`)

    assert.match(
      sourceByAdapter[adapterName],
      new RegExp(`\\b${escapedSymbol}\\b`),
      `${component.id} claims ${symbol} support in ${adapterName}, but no source symbol exists`
    )

    if (adapterName === 'reactNative') {
      assert.match(
        reactNativePublicSource,
        new RegExp(`\\b${escapedSymbol}\\b`),
        `${component.id} claims React Native support, but ${symbol} is not publicly exported`
      )
    }

    if (adapterName === 'swiftUI') {
      assert.ok(
        hasPublicSwiftSymbol(sourceByAdapter.swiftUI, symbol),
        `${component.id} claims SwiftUI support, but ${symbol} is not public`
      )
    }

    if (adapterName === 'compose') {
      assert.match(
        sourceByAdapter.compose,
        new RegExp(
          `(?:^|\\n)(?:@[^\\n]+\\n)*(?:(?:data|enum)\\s+class|class|fun(?:\\s+<[^>]+>)?|object)` +
            `\\s+${escapedSymbol}\\b`
        ),
        `${component.id} claims Compose support, but ${symbol} is not a public declaration`
      )
    }

    if (adapterName === 'arkUI') {
      assert.match(
        sourceByAdapter.arkUI,
        new RegExp(`(?:^|\\n)export\\s+struct\\s+${escapedSymbol}\\b`),
        `${component.id} claims ArkUI support, but ${symbol} is not an exported struct`
      )

      assert.match(
        arkUIPublicSource,
        new RegExp(`\\b${escapedSymbol}\\b`),
        `${component.id} claims ArkUI support, but ${symbol} is not exported from Index.ets`
      )
    }

    if (pilotCoverage.has(adapterName)) {
      pilotCoverage.set(adapterName, pilotCoverage.get(adapterName) + 1)
    }

    assert.ok(
      documentation.includes(`\`${symbol}\``),
      `${component.id} symbol ${symbol} is missing from docs/native-components.md`
    )
  }
}

for (const [adapterName, count] of pilotCoverage) {
  assert.ok(count > 0, `${adapterName} must implement at least one shared component`)
}

const nativePlatforms = new Set(['Android', 'iOS', 'macOS', 'tvOS', 'visionOS', 'watchOS'])

for (const component of registry.platformComponents) {
  assert.equal(typeof component.id, 'string')

  assert.ok(!ids.has(component.id), `Duplicate native component id: ${component.id}`)

  ids.add(component.id)

  assert.ok(Array.isArray(component.platforms) && component.platforms.length > 0)

  for (const platform of component.platforms) {
    assert.ok(nativePlatforms.has(platform), `Unsupported native platform for ${component.id}`)
  }

  assert.ok(adapterNames.includes(component.adapter), `${component.id} uses an unknown adapter`)

  assert.equal(typeof component.contract, 'string')

  assert.ok(component.contract.length > 0)

  assert.equal(typeof component.accessibility, 'string')

  assert.ok(component.accessibility.length > 0)

  assert.equal(typeof component.symbol, 'string')

  const escapedSymbol = escapeRegExp(component.symbol)

  assert.match(sourceByAdapter[component.adapter], new RegExp(`\\b${escapedSymbol}\\b`))

  if (component.adapter === 'reactNative') {
    assert.match(
      reactNativePublicSource,
      new RegExp(`\\b${escapedSymbol}\\b`),
      `${component.id} claims React Native support, but ${component.symbol} is not publicly exported`
    )
  }

  if (component.adapter === 'swiftUI') {
    assert.ok(
      hasPublicSwiftSymbol(sourceByAdapter.swiftUI, component.symbol),
      `${component.id} claims SwiftUI support, but ${component.symbol} is not public`
    )
  }

  if (component.adapter === 'compose') {
    assert.match(
      sourceByAdapter.compose,
      new RegExp(
        `(?:^|\\n)(?:@[^\\n]+\\n)*(?:(?:data|enum)\\s+class|class|fun(?:\\s+<[^>]+>)?)\\s+${escapedSymbol}\\b`
      ),
      `${component.id} claims Compose support, but ${component.symbol} is not public`
    )
  }

  assert.ok(
    documentation.includes(`\`${component.symbol}\``),
    `${component.id} symbol ${component.symbol} is missing from docs/native-components.md`
  )
}

assert.match(
  await readFile(join(repositoryRoot, 'Package.swift'), 'utf8'),
  /\.library\(name: "LumenUI"/,
  'The repository-root Swift package must expose the LumenUI product'
)

process.stdout.write(
  `Checked ${registry.components.length} shared native contracts and ` +
    `${registry.platformComponents.length} platform contracts across ${adapterNames.length} adapters ` +
    `and ${pilotAdapterNames.length} pilot adapter.\n`
)

// Keep the reviewed web/native disposition table complete as the reference catalog evolves.
const webCatalogSource = await readFile(join(repositoryRoot, 'packages/core/src/components.ts'), 'utf8')
const webCatalogBlock = webCatalogSource.split('] as const')[0]
const webNames = [...webCatalogBlock.matchAll(/^ {2}'([^']+)'/gm)].map(match => match[1])
const webAudit = await readFile(join(repositoryRoot, 'docs/lumen-4-web-native-audit.md'), 'utf8')

// The Markdown formatter pads cells to align columns, so trim each cell instead of relying on
// single-space separators. The audit table has no escaped pipes, so a plain split is exact.
const tableCells = line => {
  const cells = line
    .trim()
    .split('|')
    .map(cell => cell.trim())

  return cells.slice(1, cells.at(-1) === '' ? -1 : cells.length)
}

const auditRows = webAudit
  .split('\n')
  .filter(line => line.trimStart().startsWith('|'))
  .map(tableCells)
  .filter(cells => cells[0].startsWith('`'))

for (const row of auditRows) {
  assert.equal(row.length, 3, `Web/native audit row must have three cells: ${row[0]}`)
}

assert.deepEqual(
  auditRows.map(row => (row[0].length > 1 && row[0].endsWith('`') ? row[0].slice(1, -1) : row[0])),
  webNames,
  'Web/native audit must cover the exact reference catalog in order'
)

const nativeIds = new Set(registry.components.map(component => component.id))

for (const row of auditRows) {
  assert.ok(
    ['Counterpart', 'Composition', 'Platform / host', 'Gap'].includes(row[1]),
    'Unknown web/native audit disposition'
  )

  if (row[1] === 'Counterpart' || row[1] === 'Composition') {
    const nativeId = row[2].split('`')[1]

    assert.ok(nativeIds.has(nativeId), `Web/native audit claims a missing native contract: ${nativeId}`)
  }
}

process.stdout.write(`Reviewed all ${webNames.length} web/native catalog dispositions.\n`)
