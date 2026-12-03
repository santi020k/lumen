// cspell:words aarrow arow githb qqqqqqqqqqqqqqqq qwertyzzz serach trashcan
import * as fs from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import { loadLumenData } from './data.js'
import {
  iconNameStatus,
  iconSearchOutputSchema,
  iconUsageFor,
  nearestIconNames,
  searchIcons,
  toIconKey
} from './icons.js'

const search = (args: Parameters<typeof searchIcons>[0]) => searchIcons(args).data

const matchNames = (args: Parameters<typeof searchIcons>[0]): string[] => search(args).matches.map(match => match.name)

const readRepositoryFile = (path: string): string => {
  const readFsFile = Reflect.get(fs, 'readFileSync')

  return readFsFile(new URL(`../../../${path}`, import.meta.url), 'utf8')
}

/** Map the quoted value after `marker` to the identifier between `prefix` and `separator` on each line. */
const generatedIdentifiers = (
  source: string,
  prefix: string,
  separator: string,
  marker: string,
  quote = '"'
): Map<string, string> => {
  const identifiers = new Map<string, string>()

  for (const line of source.split('\n')) {
    const start = line.indexOf(prefix)
    const end = start === -1 ? -1 : line.indexOf(separator, start + prefix.length)
    const valueStart = end === -1 ? -1 : line.indexOf(marker, end)
    const valueEnd = valueStart === -1 ? -1 : line.indexOf(quote, valueStart + marker.length)

    if (valueEnd !== -1) {
      identifiers.set(line.slice(valueStart + marker.length, valueEnd), line.slice(start + prefix.length, end))
    }
  }

  return identifiers
}

const allIconNames = (): string[] => {
  const { names } = loadLumenData().icons

  return [...names.lucide, ...names.brand.map(name => `brand:${name}`)]
}

describe('icon snapshot', () => {
  it('bundles the canonical Lucide and brand packs with the Lumen 6 removal tables', () => {
    const { icons } = loadLumenData()

    expect(icons.packs.map(pack => [pack.id, pack.count])).toEqual([
      ['lucide', icons.names.lucide.length],
      ['brand', icons.names.brand.length]
    ])
    expect(icons.packs[1]).toMatchObject({ prefix: 'brand', source: 'font-awesome-free-brands' })
    expect(icons.names.lucide).toEqual(expect.arrayContaining(['trash', 'x', 'triangle-exclamation-point']))
    expect(icons.names.lucide).not.toContain('trash-2')
    expect(icons.names.brand).toEqual(expect.arrayContaining(['github', 'x-twitter']))
    expect(icons.names.brand).not.toContain('x')
    expect(icons.removedAliases.web['trash-2']).toBe('trash')
    expect(icons.removedAliases.native['brand:x']).toBe('brand:x-twitter')
    expect(icons.webAliases['arrow-down01']).toBe('arrow-down-0-1')
  })

  it('maps every removed name to a canonical name that still resolves', () => {
    const { removedAliases } = loadLumenData().icons

    for (const [removed, replacement] of Object.entries({ ...removedAliases.web, ...removedAliases.native })) {
      expect(iconNameStatus(removed)).toMatchObject({ kind: 'removed', replacement })
      expect(iconNameStatus(replacement)).toEqual({ kind: 'ok' })
    }
  })

  it('matches the identifiers in the generated SwiftUI, Compose, ArkUI, React Native and Dioxus catalogs', () => {
    const swift = generatedIdentifiers(
      readRepositoryFile('packages/swift/Sources/LumenUI/Icons.generated.swift'),
      'case ',
      ' = ',
      '= "'
    )

    const compose = generatedIdentifiers(
      readRepositoryFile('packages/compose/src/main/kotlin/com/santi020k/lumen/Icons.generated.kt'),
      'val ',
      ':',
      'LumenIconName("'
    )

    const arkui = generatedIdentifiers(
      readRepositoryFile('packages/arkui/src/main/ets/icons/IconNames.generated.ts'),
      '  ',
      ' = ',
      "= '",
      "'"
    )

    const reactNative = generatedIdentifiers(
      readRepositoryFile('packages/react-native/src/static-icon-exports.generated.ts').replaceAll(
        ".generated.js'",
        '"'
      ),
      'export { ',
      ' }',
      "'./static-icons/"
    )

    const dioxus = {
      brand: generatedIdentifiers(
        readRepositoryFile('packages/dioxus/src/icons/brand.rs'),
        'pub const ',
        ':',
        'name: "'
      ),
      lucide: generatedIdentifiers(
        readRepositoryFile('packages/dioxus/src/icons/lucide.rs'),
        'pub const ',
        ':',
        'name: "'
      )
    }

    const names = allIconNames()

    expect(swift.size).toBe(names.length)
    expect(arkui.size).toBe(names.length)

    for (const name of names) {
      const usage = iconUsageFor(name)
      const brand = name.startsWith('brand:')
      const key = brand ? name.slice('brand:'.length) : name

      expect(usage?.swiftui).toBe(`LumenIcon(name: .${swift.get(name)})`)
      expect(usage?.compose).toBe(`LumenIcon(name = LumenIconName.${compose.get(name)})`)
      expect(usage?.harmonyos).toBe(
        `import { LumenIcon, LumenIconName } from '@santi020k/lumen-arkui'\n\nLumenIcon({ name: LumenIconName.${arkui.get(name)} })`
      )
      expect(usage?.reactNativeGraphic).toContain(`import { ${reactNative.get(name.replaceAll(':', '-'))} }`)
      expect(usage?.dioxus).toBe(
        `Icon { icon: &icons::${brand ? 'brand' : 'lucide'}::${(brand ? dioxus.brand : dioxus.lucide).get(key)} }`
      )
    }
  })
})

describe('toIconKey', () => {
  it('normalizes names like lumen-core', () => {
    expect(toIconKey('  ArrowDown ')).toBe('arrow-down')
    expect(toIconKey('Trash2')).toBe('trash2')
    expect(toIconKey('arrow_down  left')).toBe('arrow-down-left')
    expect(toIconKey('AArrowDown')).toBe('aarrow-down')
  })
})

describe('searchIcons', () => {
  it('ranks an exact name first with usage for every target', () => {
    const report = search({ query: 'trash' })

    expect(report.matches[0]).toEqual({
      matchedBy: 'exact',
      name: 'trash',
      pack: 'lucide',
      score: 100,
      usage: {
        compose: 'LumenIcon(name = LumenIconName.Trash)',
        dioxus: 'Icon { icon: &icons::lucide::TRASH }',
        dioxusName: 'Icon { name: "trash" }',
        elements: '<lumen-icon name="trash"></lumen-icon>',
        harmonyos:
          "import { LumenIcon, LumenIconName } from '@santi020k/lumen-arkui'\n\nLumenIcon({ name: LumenIconName.Trash })",
        reactNative: '<LumenIcon name="trash" />',
        reactNativeGraphic: "import { LumenTrashIconGraphic } from '@santi020k/lumen-react-native/icons/trash'",
        swiftui: 'LumenIcon(name: .trash)',
        web: '<Icon name="trash" />',
        wearos:
          'import com.santi020k.lumen.LumenIcon\nimport com.santi020k.lumen.LumenIconName\n\nLumenIcon(name = LumenIconName.Trash)',
        widgetkit: null
      }
    })
    expect(report.matches.slice(1).every(match => match.score < 100)).toBe(true)
    expect(report.replacedBy).toBeUndefined()
    expect(iconSearchOutputSchema.parse(report)).toEqual(report)
  })

  it('normalizes camelCase and spaced queries to canonical names', () => {
    expect(matchNames({ limit: 1, query: 'ArrowLeft' })).toEqual(['arrow-left'])
    expect(matchNames({ limit: 3, query: 'arrow left' })[0]).toBe('arrow-left')
    expect(search({ limit: 1, query: 'arrow-down01' }).matches[0]).toMatchObject({
      matchedBy: 'web-alias',
      name: 'arrow-down-0-1'
    })
  })

  it('matches name words and keywords from removed names', () => {
    const arrows = search({ query: 'arrow', limit: 100 })

    expect(arrows.matches.every(match => match.name.includes('arrow'))).toBe(true)

    const alerts = search({ query: 'alert', limit: 100 })

    expect(alerts.matches.map(match => match.name)).toContain('triangle-exclamation-point')
    expect(alerts.matches.every(match => match.matchedBy === 'keyword' || match.matchedBy === 'name')).toBe(true)
  })

  it('returns the canonical replacement for a removed Lumen 6 name', () => {
    const result = searchIcons({ limit: 3, query: 'trash-2' })

    expect(result.data).toMatchObject({ removedAlias: 'trash-2', replacedBy: 'trash' })
    expect(result.data.matches[0]).toMatchObject({ matchedBy: 'replacement', name: 'trash', score: 100 })
    expect(result.text).toContain('"trash-2" was removed in Lumen 6. Use "trash" instead.')
    expect(result.data.notes[0]).toBe('Lumen 6 removed "trash-2"; use "trash".')
    expect(search({ query: 'Trash2' }).replacedBy).toBe('trash')
    expect(search({ query: 'alert-triangle' }).replacedBy).toBe('triangle-exclamation-point')
  })

  it('returns the x-twitter brand icon for the removed brand:x alias', () => {
    for (const args of [{ query: 'brand:x' }, { pack: 'brand' as const, query: 'x' }]) {
      const report = search(args)

      expect(report).toMatchObject({ removedAlias: 'brand:x', replacedBy: 'brand:x-twitter' })
      expect(report.matches[0]).toMatchObject({
        matchedBy: 'replacement',
        name: 'brand:x-twitter',
        pack: 'brand',
        usage: {
          compose: 'LumenIcon(name = LumenIconName.BrandXTwitter)',
          dioxus: 'Icon { icon: &icons::brand::X_TWITTER }',
          swiftui: 'LumenIcon(name: .brandXTwitter)',
          web: '<Icon name="brand:x-twitter" />'
        }
      })
      expect(report.notes.some(note => note.includes('registerLumenBrandIcons()'))).toBe(true)
    }

    const lucideX = search({ query: 'x' })

    expect(lucideX.replacedBy).toBeUndefined()
    expect(lucideX.matches[0]).toMatchObject({ matchedBy: 'exact', name: 'x', pack: 'lucide' })
  })

  it('filters by pack', () => {
    expect(search({ query: 'github' }).matches[0]).toMatchObject({ name: 'brand:github', pack: 'brand' })
    expect(search({ pack: 'lucide', query: 'github' }).matches.every(match => match.pack === 'lucide')).toBe(true)
    expect(search({ pack: 'brand', query: 'arrow' }).matches.every(match => match.pack === 'brand')).toBe(true)
    expect(search({ pack: 'lucide', query: 'brand:github' }).total).toBe(0)
  })

  it('bounds the limit', () => {
    const defaults = search({ query: 'arrow' })

    expect(defaults.limit).toBe(20)
    expect(defaults.matches).toHaveLength(20)
    expect(defaults.total).toBeGreaterThan(20)
    expect(search({ limit: 1, query: 'arrow' }).matches).toHaveLength(1)
    expect(search({ limit: 0, query: 'arrow' })).toMatchObject({ limit: 1 })
    expect(search({ limit: 500, query: 'arrow' })).toMatchObject({ limit: 100 })
    expect(search({ limit: 500, query: 'arrow' }).matches).toHaveLength(100)
  })

  it('reports empty and unmatched queries', () => {
    const empty = searchIcons({ query: '   ' })

    expect(empty.isError).toBe(true)
    expect(empty.data).toMatchObject({ matches: [], total: 0 })

    const none = searchIcons({ query: 'qwertyzzz', pack: 'brand' })

    expect(none.isError).toBeUndefined()
    expect(none.data).toMatchObject({ matches: [], notes: [], pack: 'brand', total: 0 })
    expect(none.text).toContain('No Lumen icons match "qwertyzzz"')
    expect(iconSearchOutputSchema.parse(none.data)).toEqual(none.data)
  })

  it('stays fast on adversarial queries', () => {
    for (const query of ['a'.repeat(200), 'a-'.repeat(100), ':'.repeat(200), `${'brand:'.repeat(30)}x`]) {
      const started = performance.now()

      searchIcons({ query })
      expect(performance.now() - started).toBeLessThan(1_500)
    }

    const started = performance.now()

    searchIcons({ query: 'x'.repeat(500_000) })
    expect(toIconKey(' '.repeat(200_000))).toBe('')
    expect(performance.now() - started).toBeLessThan(1_500)
  })
})

describe('iconNameStatus and nearestIconNames', () => {
  it('resolves names the way the web runtime does', () => {
    expect(iconNameStatus('trash')).toEqual({ kind: 'ok' })
    expect(iconNameStatus('ArrowDown')).toEqual({ kind: 'ok' })
    expect(iconNameStatus('arrow-down01')).toEqual({ kind: 'ok' })
    expect(iconNameStatus('brand:github')).toEqual({ kind: 'ok' })
    expect(iconNameStatus('TriangleAlert')).toEqual({
      kind: 'removed',
      removed: 'triangle-alert',
      replacement: 'triangle-exclamation-point'
    })
    expect(iconNameStatus('Trash2')).toMatchObject({ kind: 'removed', replacement: 'trash' })
    expect(iconNameStatus('brand:x')).toMatchObject({ kind: 'removed', replacement: 'brand:x-twitter' })
    const lucideVersion = loadLumenData().icons.packs.find(pack => pack.id === 'lucide')?.version ?? 'missing'

    expect(iconNameStatus('serach')).toMatchObject({
      catalog: `Lucide ${lucideVersion}`,
      key: 'serach',
      kind: 'unknown',
      pack: 'lucide'
    })
    expect(iconNameStatus('brand:nope')).toMatchObject({ key: 'nope', kind: 'unknown', pack: 'brand' })
    expect(iconNameStatus('my-pack:thing')).toEqual({ kind: 'unchecked' })
    expect(iconNameStatus('  ')).toEqual({ kind: 'unchecked' })
  })

  it('suggests close spellings and shared words', () => {
    expect(nearestIconNames('serach', 'lucide')[0]).toBe('search')
    expect(nearestIconNames('arow-left', 'lucide')[0]).toBe('arrow-left')
    expect(nearestIconNames('trash-can', 'lucide')[0]).toBe('trash')
    expect(nearestIconNames('trashcan', 'lucide')[0]).toBe('trash')
    expect(nearestIconNames('githb', 'brand')[0]).toBe('brand:github')
    expect(nearestIconNames('qqqqqqqqqqqqqqqq', 'lucide')).toEqual([])
    expect(nearestIconNames('a'.repeat(65), 'lucide')).toEqual([])
    expect(nearestIconNames('arrow', 'lucide', loadLumenData(), 5)).toHaveLength(5)
  })
})
