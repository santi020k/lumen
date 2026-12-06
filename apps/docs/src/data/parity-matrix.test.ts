import { existsSync, readdirSync, readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import webRegistry from '../../../../registry/lumen.registry.json'
import nativeRegistry from '../../../../registry/native-components.json'
import webApiBaseline from '../../../../registry/web-api-baseline.json'
import { toSlug } from '../lib/routes'

import { componentDocs } from './docs'
import { getNativeComponentsForPlatform, type NativePlatformId, nativeComponentDocs } from './native-components'
import {
  deriveParityMatrix,
  type ParityAdapterId,
  type ParityCell,
  type ParityMatrixSources,
  parityContractAliases,
  parityMatrix,
  toContractId
} from './parity-matrix'

const nativeAdapters = ['reactNative', 'swiftUI', 'compose', 'arkUI'] as const
const webAdapters = ['astro', 'react', 'elements'] as const
const webAndRustAdapters = [...webAdapters, 'dioxus'] as const
const routedPlatforms: readonly NativePlatformId[] = ['react-native', 'apple', 'android']
const pagesDirectory = new URL('../pages/', import.meta.url)
const dioxusSource = new URL('../../../../packages/dioxus/src/', import.meta.url)

const webDocNames = new Set(componentDocs.map(component => component.name))
const webNames = webRegistry.components.map(component => component.name)

const sources: ParityMatrixSources = {
  aliases: parityContractAliases,
  nativeDocs: nativeComponentDocs,
  nativeRegistry,
  webApiBaseline,
  webDocNames,
  webRegistry
}

const cellFor = (cells: readonly ParityCell[], adapterId: ParityAdapterId): ParityCell => {
  const match = cells.find(entry => entry.adapterId === adapterId)

  if (!match) throw new Error(`Missing ${adapterId} cell`)

  return match
}

const registrySymbol = (symbols: Readonly<Record<string, string | undefined>>, adapter: string): string | undefined =>
  symbols[adapter]

const contractRow = (id: string) => {
  const row = parityMatrix.contracts.find(entry => entry.id === id)

  if (!row) throw new Error(`Missing contract row ${id}`)

  return row
}

/** Names of `#[component]` functions, read line by line the way check:dioxus-coverage reads them. */
const dioxusComponentNames = (): Set<string> => {
  const names = new Set<string>()
  const files = readdirSync(dioxusSource, { encoding: 'utf8', recursive: true }).filter(file => file.endsWith('.rs'))

  for (const file of files) {
    let pending = false

    for (const line of readFileSync(new URL(file, dioxusSource), 'utf8').split('\n')) {
      const trimmed = line.trim()

      if (trimmed.startsWith('#[component]')) {
        pending = true
      } else if (pending && trimmed.startsWith('pub fn ')) {
        const rest = trimmed.slice('pub fn '.length)
        let end = 0

        while (end < rest.length && /[A-Za-z0-9_]/u.test(rest.charAt(end))) end += 1

        names.add(rest.slice(0, end))
        pending = false
      } else if (pending && trimmed !== '' && !trimmed.startsWith('//') && !trimmed.startsWith('#[')) {
        pending = false
      }
    }
  }

  return names
}

describe('cross-platform parity matrix', () => {
  it('lists every native contract once, in exactly one category group', () => {
    const ids = parityMatrix.contracts.map(row => row.id)
    const groupedIds = parityMatrix.contractGroups.flatMap(group => group.rows.map(row => row.id))

    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(nativeRegistry.components.map(component => component.id).sort())
    expect([...groupedIds].sort()).toEqual([...ids].sort())
    expect(parityMatrix.summary.contractCount).toBe(nativeRegistry.components.length)
  })

  it('gives every row one cell per adapter in column order', () => {
    const order = parityMatrix.adapters.map(adapter => adapter.id)

    expect(order).toEqual([...webAndRustAdapters, ...nativeAdapters])

    for (const row of parityMatrix.contracts) {
      expect(row.cells.map(entry => entry.adapterId)).toEqual(order)
    }

    for (const row of parityMatrix.webOnly) {
      expect(row.cells.map(entry => entry.adapterId)).toEqual([...webAndRustAdapters])
    }
  })

  it('counts each native adapter exactly as the registry declares its symbols', () => {
    for (const adapter of nativeAdapters) {
      const declared = nativeRegistry.components.filter(
        component => registrySymbol(component.symbols, adapter) !== undefined
      )
      const coverage = parityMatrix.summary.coverage.find(entry => entry.adapterId === adapter)
      const extras = nativeRegistry.platformComponents.filter(component => component.adapter === adapter)

      expect(coverage?.contracts).toBe(declared.length)
      expect(coverage?.components).toBe(declared.length + extras.length)

      for (const component of nativeRegistry.components) {
        const entry = cellFor(contractRow(component.id).cells, adapter)

        expect(entry.symbol).toBe(registrySymbol(component.symbols, adapter))
      }
    }
  })

  it('marks every ArkUI cell as pilot, matching the registry adapter maturity', () => {
    const arkUI = parityMatrix.adapters.find(adapter => adapter.id === 'arkUI')
    const arkCells = parityMatrix.contracts.map(row => cellFor(row.cells, 'arkUI'))

    expect(nativeRegistry.adapters.arkUI.maturity).toBe('pilot')
    expect(arkUI?.pilot).toBe(true)
    expect(arkCells.filter(entry => entry.status !== 'unavailable').length).toBeGreaterThan(0)

    for (const entry of arkCells) {
      expect(['pilot', 'unavailable']).toContain(entry.status)
      expect(entry.href).toBeUndefined()
    }

    expect(parityMatrix.adapters.filter(adapter => adapter.pilot).map(adapter => adapter.id)).toEqual(['arkUI'])
  })

  it('keeps every alias in the registries, justified, and unique', () => {
    const registryNames = new Set(webNames)
    const nativeIds = new Set(nativeRegistry.components.map(component => component.id))

    expect(new Set(parityContractAliases.map(alias => alias.nativeId)).size).toBe(parityContractAliases.length)

    for (const alias of parityContractAliases) {
      expect(registryNames.has(alias.webName)).toBe(true)
      expect(nativeIds.has(alias.nativeId)).toBe(true)
      expect(alias.reason.trim().length).toBeGreaterThan(20)
      expect(contractRow(alias.nativeId).web).toMatchObject({ matchedBy: 'alias', name: alias.webName })
    }
  })

  it('matches the native toggle switch to the web Switch and the pressed-state Toggle to the toggle button', () => {
    expect(contractRow('toggle').web?.name).toBe('Switch')
    expect(contractRow('toggle-button').web).toMatchObject({ matchedBy: 'alias', name: 'Toggle' })
    expect(parityMatrix.webOnly.some(row => row.name === 'Toggle')).toBe(false)
  })

  it('matches the remaining contracts by kebab-cased name only', () => {
    const aliased = new Set(parityContractAliases.map(alias => alias.nativeId))

    for (const row of parityMatrix.contracts) {
      if (row.web === undefined || aliased.has(row.id)) continue

      expect(row.web.matchedBy).toBe('name')
      expect(toContractId(row.web.name)).toBe(row.id)
    }
  })

  it('accounts for every web registry component exactly once', () => {
    const matched = parityMatrix.contracts.flatMap(row => (row.web ? [row.web.name] : []))
    const webOnly = parityMatrix.webOnly.map(row => row.name)

    expect(new Set(matched).size).toBe(matched.length)
    expect(matched.filter(name => webOnly.includes(name))).toEqual([])
    expect([...matched, ...webOnly].sort()).toEqual([...webNames].sort())
    expect(parityMatrix.summary.webComponentCount).toBe(webNames.length)
    expect(parityMatrix.summary.webOnlyComponentCount + parityMatrix.summary.webMatchedContractCount).toBe(
      webNames.length
    )
  })

  it('derives web adapter cells from the public entrypoint exports', () => {
    const exportsFor = {
      astro: new Set(webApiBaseline.packages.astro.supported),
      elements: new Set(webApiBaseline.packages.elements.supported),
      react: new Set(webApiBaseline.packages.react.supported)
    }

    const rows = [
      ...parityMatrix.contracts.flatMap(row => (row.web ? [{ cells: row.cells, name: row.web.name }] : [])),
      ...parityMatrix.webOnly
    ]

    for (const { cells, name } of rows) {
      for (const adapter of webAdapters) {
        const exportSymbol = adapter === 'elements' ? `Lumen${name}Element` : name
        const symbol = adapter === 'elements' ? `lumen-${toContractId(name)}` : name
        const expected = exportsFor[adapter].has(exportSymbol)
          ? { status: 'available', symbol }
          : { status: 'unavailable' }

        expect(cellFor(cells, adapter)).toMatchObject(expected)
      }
    }

    for (const row of parityMatrix.contracts.filter(entry => entry.web === undefined)) {
      for (const adapter of webAndRustAdapters) {
        expect(cellFor(row.cells, adapter).status).toBe('unavailable')
      }
    }
  })

  it('backs every Dioxus cell with a #[component] of the same name', () => {
    const declared = dioxusComponentNames()
    const dioxusCells = [
      ...parityMatrix.contracts.map(row => cellFor(row.cells, 'dioxus')),
      ...parityMatrix.webOnly.map(row => cellFor(row.cells, 'dioxus'))
    ]

    const available = dioxusCells.filter(entry => entry.status === 'available')
    const undeclared = available.filter(entry => entry.symbol === undefined || !declared.has(entry.symbol))

    expect(undeclared).toEqual([])
    expect(available).toHaveLength(
      parityMatrix.summary.webMatchedContractCount + parityMatrix.summary.webOnlyComponentCount
    )
  })

  it('links only to documentation routes that exist', () => {
    const nativeRoutes = new Set(
      routedPlatforms.flatMap(platform =>
        getNativeComponentsForPlatform(platform).map(component => `/docs/${platform}/components/${component.slug}`)
      )
    )

    const webRoutes = new Set(componentDocs.map(component => `/docs/components/${toSlug(component.name)}`))

    const links = [
      ...parityMatrix.contracts.flatMap(row => [row.web?.href, ...row.cells.map(entry => entry.href)]),
      ...parityMatrix.webOnly.flatMap(row => [row.href, ...row.cells.map(entry => entry.href)]),
      ...parityMatrix.platformExtras.map(row => row.href)
    ].filter(href => href !== undefined)

    expect(links.length).toBeGreaterThan(0)

    for (const href of links) {
      expect(nativeRoutes.has(href) || webRoutes.has(href)).toBe(true)
    }

    for (const adapter of parityMatrix.adapters) {
      if (adapter.guideHref === undefined) continue

      const [, , section, page] = adapter.guideHref.split('/')
      const exists =
        section === 'frameworks'
          ? existsSync(new URL(`docs/frameworks/${page}.astro`, pagesDirectory))
          : routedPlatforms.some(platform => platform === section) && page === 'components'

      expect(exists).toBe(true)
    }
  })

  it('lists single-platform components separately with their registry symbols', () => {
    expect(parityMatrix.platformExtras.map(row => row.id).sort()).toEqual(
      nativeRegistry.platformComponents.map(component => component.id).sort()
    )

    for (const component of nativeRegistry.platformComponents) {
      const row = parityMatrix.platformExtras.find(entry => entry.id === component.id)

      expect(row).toMatchObject({ adapterId: component.adapter, symbol: component.symbol })
    }

    const link = parityMatrix.webOnly.find(row => row.name === 'Link')

    expect(link?.platformSymbols).toEqual([{ adapterId: 'swiftUI', symbol: 'LumenLink' }])
  })

  it('summarizes the rows it renders', () => {
    const { summary } = parityMatrix
    const stable = parityMatrix.adapters.filter(adapter => !adapter.pilot).map(adapter => adapter.id)

    expect(summary.nativeOnlyContractCount).toBe(parityMatrix.contracts.filter(row => !row.web).length)
    expect(summary.webMatchedContractCount + summary.nativeOnlyContractCount).toBe(summary.contractCount)
    expect(summary.platformExtraCount).toBe(nativeRegistry.platformComponents.length)
    expect(summary.universalContractCount).toBe(
      nativeRegistry.components.filter(component => component.tier === 'universal').length
    )
    expect(summary.contractsOnEveryStableAdapter).toBe(
      parityMatrix.contracts.filter(row =>
        stable.every(adapterId => cellFor(row.cells, adapterId).status === 'available')
      ).length
    )
    expect(summary.contractsOnEveryStableAdapter).toBeGreaterThan(0)
  })

  it('fails closed when the sources disagree', () => {
    expect(() =>
      deriveParityMatrix({
        ...sources,
        aliases: [{ nativeId: 'gauge', reason: 'A deliberately invalid alias target.', webName: 'Gauge' }]
      })
    ).toThrow('not in the web registry')

    expect(() =>
      deriveParityMatrix({
        ...sources,
        aliases: [{ nativeId: 'checkbox', reason: 'Repeats the existing name match.', webName: 'Checkbox' }]
      })
    ).toThrow('repeats a name match')

    expect(() =>
      deriveParityMatrix({
        ...sources,
        aliases: [{ nativeId: 'gauge', reason: 'Claims a web component another contract owns.', webName: 'Button' }]
      })
    ).toThrow('more than one native contract')

    expect(() =>
      deriveParityMatrix({
        ...sources,
        nativeRegistry: {
          ...nativeRegistry,
          components: [
            ...nativeRegistry.components,
            { accessibility: 'A', contract: 'C', id: 'undocumented', symbols: { swiftUI: 'LumenX' }, tier: 'shared' }
          ]
        }
      })
    ).toThrow('undocumented has no native documentation')

    expect(() =>
      deriveParityMatrix({
        ...sources,
        nativeRegistry: {
          ...nativeRegistry,
          components: [
            { accessibility: 'A', contract: 'C', id: 'theme', symbols: { flutter: 'LumenTheme' }, tier: 'shared' }
          ]
        }
      })
    ).toThrow('unknown adapter "flutter"')

    expect(() =>
      deriveParityMatrix({ ...sources, webApiBaseline: { packages: { astro: {}, elements: {}, react: {} } } })
    ).toThrow('must be an array')
  })
})

describe('toContractId', () => {
  it('kebab-cases registry names and keeps acronyms together', () => {
    expect(toContractId('Button')).toBe('button')
    expect(toContractId('AlertDialog')).toBe('alert-dialog')
    expect(toContractId('QRCode')).toBe('qr-code')
    expect(toContractId('InputOTP')).toBe('input-otp')
    expect(toContractId('')).toBe('')
  })

  it('stays linear on adversarial input', () => {
    // 50,000 lowercase-to-uppercase boundaries, then one long acronym that gains no further hyphens.
    const name = `${'Ab'.repeat(50_000)}${'A'.repeat(50_000)}`
    const started = performance.now()
    const id = toContractId(name)

    expect(id).toHaveLength(name.length + 50_000)
    expect(performance.now() - started).toBeLessThan(1000)
  })
})
