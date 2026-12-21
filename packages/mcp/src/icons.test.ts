// cspell:words aarrow arow githb qqqqqqqqqqqqqqqq qwertyzzz serach trashcan
import * as fs from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import { loadLumenData } from './data.js'
import {
  iconNameStatus,
  iconSearchOutputSchema,
  iconUsageFor,
  type LumenIconFramework,
  lumenIconFrameworks,
  nearestIconNames,
  searchIcons,
  toIconKey
} from './icons.js'

type SearchArgs = Omit<Parameters<typeof searchIcons>[0], 'framework'>

/** A search without `framework`, whose matches carry usage for every target. */
const search = (args: SearchArgs) => {
  const report = searchIcons(args).data

  if ('framework' in report) throw new Error('Expected usage for every target.')

  return report
}

/** A search for one target, whose matches carry a single snippet. */
const searchFor = (framework: LumenIconFramework, args: SearchArgs) => {
  const report = searchIcons({ ...args, framework }).data

  if (!('framework' in report)) throw new Error(`Expected a ${framework} report.`)

  return report
}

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
      readRepositoryFile('packages/swift/Sources/LumenIcons/Icons.generated.swift'),
      'case ',
      ' = ',
      '= "'
    )

    // LumenIcons maps each property to a drawable, and LumenIconCatalog maps each name to the same drawable.
    const composeProperties = generatedIdentifiers(
      readRepositoryFile('packages/compose/icons/src/main/kotlin/com/santi020k/lumen/LumenIcons.generated.kt'),
      'val ',
      ':',
      'R.drawable.',
      ')'
    )

    const compose = new Map<string, string>()

    for (const line of readRepositoryFile(
      'packages/compose/icons/src/main/kotlin/com/santi020k/lumen/LumenIconCatalog.generated.kt'
    ).split('\n')) {
      const [name, drawable] = line.trim().split(' -> R.drawable.')
      const property = drawable === undefined ? undefined : composeProperties.get(drawable)

      if (name?.startsWith('"') && property) compose.set(name.slice(1, -1), property)
    }

    // Biome ignores `*.generated.*`, so the ArkUI catalog keeps the generator's double-quoted strings.
    const arkui = generatedIdentifiers(
      readRepositoryFile('packages/arkui/src/main/ets/icons/IconNames.generated.ts'),
      '  ',
      ' = ',
      '= "'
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
    const { webAliases } = loadLumenData().icons
    // The native catalogs also keep the names of icons Lucide renamed, which resolve as web aliases.
    const renamed = [...swift.keys()].filter(name => !names.includes(name))

    expect(renamed).toEqual(expect.arrayContaining(['link-2', 'square-split-horizontal', 'unlink']))

    for (const name of renamed) expect(names).toContain(webAliases[name])

    expect(swift.size).toBe(names.length + renamed.length)
    expect(compose.size).toBe(swift.size)
    expect(arkui.size).toBe(swift.size)

    for (const name of names) {
      const usage = iconUsageFor(name)
      const brand = name.startsWith('brand:')
      const key = brand ? name.slice('brand:'.length) : name

      expect(usage?.swiftui).toBe(`LumenIcon(name: .${swift.get(name)})`)
      expect(usage?.compose).toBe(`LumenIcon(name = LumenIcons.${compose.get(name)})`)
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
        compose: 'LumenIcon(name = LumenIcons.Trash)',
        dioxus: 'Icon { icon: &icons::lucide::TRASH }',
        dioxusName: 'Icon { name: "trash" }',
        elements: '<lumen-icon name="trash"></lumen-icon>',
        harmonyos:
          "import { LumenIcon, LumenIconName } from '@santi020k/lumen-arkui'\n\nLumenIcon({ name: LumenIconName.Trash })",
        reactNative:
          "import { LumenTrashIconGraphic } from '@santi020k/lumen-react-native/icons/trash'\n\n<LumenIcon icon={LumenTrashIconGraphic} />",
        reactNativeGraphic: "import { LumenTrashIconGraphic } from '@santi020k/lumen-react-native/icons/trash'",
        swiftui: 'LumenIcon(name: .trash)',
        web: '<Icon name="trash" />',
        wearos:
          'import com.santi020k.lumen.LumenIcon\nimport com.santi020k.lumen.LumenIcons\n\nLumenIcon(name = LumenIcons.Trash)',
        widgetkit: null
      }
    })
    expect(report.matches.slice(1).every(match => match.score < 100)).toBe(true)
    expect(report.replacedBy).toBeUndefined()
    expect(iconSearchOutputSchema.parse(report)).toEqual(report)
  })

  it('returns every icon a multi-name query lists before partial matches', () => {
    const report = search({ limit: 10, query: 'menu, plus folder alert-triangle' })
    const leading = report.matches.slice(0, 4)

    expect(leading.map(match => match.name)).toEqual(['menu', 'plus', 'folder', 'triangle-exclamation-point'])
    expect(leading.map(match => match.matchedBy)).toEqual(['exact', 'exact', 'exact', 'replacement'])
    expect(leading.every(match => match.score === 100)).toBe(true)
  })

  it('returns only the listed icons when every name in a long list resolves', () => {
    const names = [
      'menu',
      'layout-dashboard',
      'folder',
      'settings',
      'plus',
      'ellipsis',
      'pencil',
      'trash',
      'triangle-alert',
      'arrow-up-down',
      'x'
    ]
    const report = search({ limit: 30, query: names.join(' ') })

    // Lucide renamed triangle-alert, so its replacement stands in for it.
    expect(report.matches.map(match => match.name)).toEqual(
      names.map(name => (name === 'triangle-alert' ? 'triangle-exclamation-point' : name))
    )
    expect(report.matches.every(match => match.score === 100)).toBe(true)
  })

  it('keeps partial matches for a phrase or a list with an unknown name', () => {
    expect(matchNames({ limit: 5, query: 'menu plus no-such-icon' }).length).toBeGreaterThan(2)
    expect(matchNames({ limit: 5, query: 'delete user' })).toHaveLength(5)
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
          compose: 'LumenIcon(name = LumenIcons.BrandXTwitter)',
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

describe('searchIcons with a framework', () => {
  const ellipsis = { limit: 5, query: 'ellipsis' }

  it('returns the React static import and nothing for other targets', () => {
    const report = searchFor('react', ellipsis)

    expect(report.framework).toBe('react')
    expect(report.matches[0]).toEqual({
      code: "import { Icon, Ellipsis } from '@santi020k/lumen-react/icons'\n\n<Icon icon={Ellipsis} />",
      matchedBy: 'exact',
      name: 'ellipsis',
      pack: 'lucide',
      score: 100
    })

    for (const match of report.matches) {
      expect(Object.keys(match).sort()).toEqual(['code', 'matchedBy', 'name', 'pack', 'score'])
      expect(match.code).toContain('@santi020k/lumen-react/icons')
    }

    const serialized = JSON.stringify(report)

    for (const other of ['<lumen-icon', 'LumenIconName', 'lumen-arkui', 'icons::lucide', 'lumen-react-native'])
      expect(serialized).not.toContain(other)

    expect(report.notes.some(note => note.startsWith('React: static exports'))).toBe(true)
    expect(report.notes.some(note => note.startsWith('Native:'))).toBe(false)
    expect(serialized.length * 3).toBeLessThan(JSON.stringify(search(ellipsis)).length)
    expect(iconSearchOutputSchema.parse(report)).toEqual(report)
  })

  it('keeps the same ranking as the unfiltered search', () => {
    expect(searchFor('react', ellipsis).matches.map(match => match.name)).toEqual(
      search(ellipsis).matches.map(match => match.name)
    )
  })

  it('explains the v7 icon delivery paths in framework-specific searches', () => {
    const react = searchFor('react', ellipsis).notes.join(' ')
    const swift = searchFor('swiftui', ellipsis).notes.join(' ')

    expect(react).toContain('loads the selected icon on demand')
    expect(react).not.toContain('whole catalog')
    expect(swift).toContain('link and import LumenUI and LumenIcons')
    expect(swift).toContain('LumenIcon(systemName:) needs only LumenUI')
  })

  it('aliases React icon exports that share a component name', () => {
    expect(searchFor('react', { limit: 1, query: 'calendar' }).matches[0]?.code).toBe(
      "import { Icon, Calendar as CalendarIcon } from '@santi020k/lumen-react/icons'\n\n<Icon icon={CalendarIcon} />"
    )
  })

  it('renders React brand icons by name after registration', () => {
    const report = searchFor('react', { limit: 1, query: 'github' })

    expect(report.matches[0]?.code).toBe(
      'import { Icon } from \'@santi020k/lumen-react\'\n\n<Icon name="brand:github" />'
    )
    expect(report.notes.some(note => note.startsWith('Brand icons have no static export'))).toBe(true)
  })

  const sharedUsage = [
    ['astro', 'web'],
    ['compose', 'compose'],
    ['dioxus', 'dioxus'],
    ['elements', 'elements'],
    ['harmonyos', 'harmonyos'],
    ['react-native', 'reactNative'],
    ['swiftui', 'swiftui'],
    ['wearos', 'wearos']
  ] as const

  it('covers every framework', () => {
    expect([...sharedUsage.map(([framework]) => framework), 'react', 'widgetkit'].sort()).toEqual(
      [...lumenIconFrameworks].sort()
    )
  })

  it.each(sharedUsage)('returns the %s usage from the full report', (framework, key) => {
    const usage = search({ limit: 1, query: 'trash' }).matches[0]?.usage

    expect(searchFor(framework, { limit: 1, query: 'trash' }).matches[0]?.code).toBe(usage?.[key])
  })

  it('reports no canonical WidgetKit usage', () => {
    const report = searchIcons({ framework: 'widgetkit', limit: 1, query: 'trash' })

    expect(report.data.matches[0]).toMatchObject({ code: null, name: 'trash' })
    expect(report.text).toContain('- trash (lucide, exact): no canonical usage on this target')
    expect(report.text).toContain('for widgetkit')
  })

  it('keeps the framework on empty and unmatched queries', () => {
    expect(searchIcons({ framework: 'react', query: '  ' }).data).toMatchObject({ framework: 'react', total: 0 })

    const none = searchFor('astro', { query: 'qwertyzzz' })

    expect(none).toMatchObject({ framework: 'astro', matches: [], total: 0 })
    expect(iconSearchOutputSchema.parse(none)).toEqual(none)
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
