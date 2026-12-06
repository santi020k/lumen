// Generates locale-sensitive unit patterns that ICU4X's categorized unit formatter does not yet
// expose for every ECMA-402 unit. Source: Unicode CLDR 49, published by unicode-org as
// cldr-units-full. Downloaded bytes are integrity-checked before reading; no package is installed.
// cspell:words CLDR tgz octal
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

import { dioxusLocaleRuntime, requireDioxusLocaleRuntime } from './lib/dioxus-locale-runtime.mjs'

requireDioxusLocaleRuntime()

const source = 'https://registry.npmjs.org/cldr-units-full/-/cldr-units-full-49.0.0.tgz'
const integrity = 'mN0hQU8m8PGUxBfkEexMJDu1jOFPtu7yArCA8SSOKmmiYj05f1OwxzpkzXt7l9/yzfF2xKZM64m/JmMM8bhhxg=='
const response = await fetch(source)

if (!response.ok) throw new Error(`CLDR download failed: ${response.status}`)

const compressed = Buffer.from(await response.arrayBuffer())

if (createHash('sha512').update(compressed).digest('base64') !== integrity)
  throw new Error('CLDR download failed its pinned SHA-512 integrity check')

const archive = gunzipSync(compressed)
const widths = ['short', 'narrow', 'long']
const plurals = ['zero', 'one', 'two', 'few', 'many', 'other']
const sanctioned = new Set(Intl.supportedValuesOf('unit'))
const strings = []
const stringIds = new Map()
const tables = []
const tableIds = new Map()
const locales = []
let license
const symbols = []
const symbolIds = new Map()
const numberingSystems = Intl.supportedValuesOf('numberingSystem')

const numberSymbols = (locale, numberingSystem) => {
  const options = numberingSystem ? { numberingSystem } : {}
  const exponent = new Intl.NumberFormat(locale, { ...options, notation: 'scientific' })
    .formatToParts(1000)
    .find(part => part.type === 'exponentSeparator')?.value
  if (!exponent) throw new Error(`Missing scientific exponent separator for ${locale}`)
  const percent = [0, -1, 1].map(sign => {
    const parts = new Intl.NumberFormat(locale, {
      ...options,
      style: 'percent',
      signDisplay: sign === 0 ? 'never' : 'always'
    }).formatToParts(sign < 0 ? -1 : 1)
    let numberSeen = false
    return intern(
      parts
        .map(part => {
          if (!['integer', 'fraction', 'decimal', 'group'].includes(part.type)) return part.value
          if (numberSeen) return ''
          numberSeen = true
          return '{0}'
        })
        .join('')
    )
  })
  const separator = (value, type, extra = {}) => {
    const text = new Intl.NumberFormat(locale, { ...options, ...extra })
      .formatToParts(value)
      .find(part => part.type === type)?.value
    if (!text) throw new Error(`Missing ${type} separator for ${locale} ${numberingSystem ?? ''}`)
    return intern(text)
  }
  // ICU4X stores a sign as the text before and after the digits; record Intl's text for both.
  const affixes = (value, signDisplay) => {
    const parts = new Intl.NumberFormat(locale, { ...options, signDisplay }).formatToParts(value)
    const first = parts.findIndex(part => part.type === 'integer')
    const last = parts.findLastIndex(part => part.type === 'integer')
    if (first < 0) throw new Error(`Missing signed integer for ${locale} ${numberingSystem ?? ''}`)
    return [parts.slice(0, first), parts.slice(last + 1)].map(side => intern(side.map(part => part.value).join('')))
  }
  const record = {
    exponent: intern(exponent),
    percent,
    decimal: separator(1.5, 'decimal'),
    group: separator(1234567, 'group', { useGrouping: 'always' }),
    minus: affixes(-1, 'auto'),
    plus: affixes(1, 'always')
  }
  const key = JSON.stringify(record)
  if (!symbolIds.has(key)) {
    symbolIds.set(key, symbols.length)
    symbols.push(record)
  }
  return symbolIds.get(key)
}

const intern = text => {
  if (typeof text !== 'string') throw new Error('Expected a CLDR pattern string')

  if (!stringIds.has(text)) {
    stringIds.set(text, strings.length)
    strings.push(text)
  }

  return stringIds.get(text)
}

const unitId = key => key.slice(key.indexOf('-') + 1)
const useful = key => {
  const id = unitId(key)

  if (sanctioned.has(id)) return true

  const [numerator, denominator, extra] = id.split('-per-')

  return extra === undefined && sanctioned.has(numerator) && sanctioned.has(denominator)
}

// Read only regular JSON members in memory. No archive path is written to the filesystem.
for (let offset = 0; offset + 512 <= archive.length; ) {
  const header = archive.subarray(offset, offset + 512)
  const name = header.subarray(0, 100).toString('utf8').split('\0')[0]

  if (!name) break

  const octal = header.subarray(124, 136).toString('ascii').replaceAll('\0', '').trim()
  const size = Number.parseInt(octal, 8)

  if (!Number.isSafeInteger(size) || size < 0 || offset + 512 + size > archive.length)
    throw new Error('Invalid CLDR archive member size')

  const match = /^package\/main\/([A-Za-z0-9-]+)\/units\.json$/u.exec(name)

  if (name === 'package/LICENSE') license = archive.subarray(offset + 512, offset + 512 + size).toString('utf8')

  if (match && (header[156] === 0 || header[156] === 48)) {
    const locale = match[1]
    const document = JSON.parse(archive.subarray(offset + 512, offset + 512 + size).toString('utf8'))
    const units = document.main?.[locale]?.units

    if (!units?.long || !units.short || !units.narrow) throw new Error(`Missing unit widths for ${locale}`)

    const keys = Object.keys(units.long)
      .filter(useful)
      .sort((left, right) => unitId(left).localeCompare(unitId(right), 'en'))
    const entries = keys.map(key => {
      const patterns = widths.map(width => {
        const item = units[width][key]

        if (!item?.['unitPattern-count-other']) throw new Error(`Missing ${locale} ${width} ${key} pattern`)

        return plurals.map(plural => intern(item[`unitPattern-count-${plural}`] ?? item['unitPattern-count-other']))
      })

      return { id: unitId(key), patterns, per: widths.map(width => intern(units[width][key].perUnitPattern ?? '')) }
    })
    const per = widths.map(width => intern(units[width].per.compoundUnitPattern))
    const serialized = JSON.stringify({ entries, per })

    if (!tableIds.has(serialized)) {
      tableIds.set(serialized, tables.length)
      tables.push({ entries, per })
    }

    const defaults = numberSymbols(locale)
    const systems = numberingSystems
      .map(system => [system, numberSymbols(locale, system)])
      .filter(([, index]) => index !== defaults)
    locales.push({ locale, table: tableIds.get(serialized), defaults, systems })
  }

  offset += 512 + Math.ceil(size / 512) * 512
}

const rustString = text =>
  `"${[...text]
    .map(character => {
      const point = character.codePointAt(0)

      if (character === '"' || character === '\\') return `\\${character}`
      if (point < 0x20 || (point >= 0x7f && point <= 0xa0) || (point >= 0x2000 && point <= 0x206f))
        return `\\u{${point.toString(16)}}`

      return character
    })
    .join('')}"`
const rows = [
  '// Generated by scripts/generate-dioxus-unit-locales.mjs. Do not edit.',
  '// Unicode CLDR 49.0.0; Unicode-3.0 license. See LOCALE_NOTICES.md.',
  `// Numeric symbols: ${dioxusLocaleRuntime}.`,
  '#![allow(missing_docs)]',
  "pub(super) struct Unit { pub id: &'static str, pub patterns: [[usize; 6]; 3], pub per: [usize; 3] }",
  "pub(super) struct Table { pub units: &'static [Unit], pub per: [usize; 3] }",
  'pub(super) struct Symbols { pub exponent: usize, pub percent: [usize; 3], pub decimal: usize, pub group: usize, pub minus: [usize; 2], pub plus: [usize; 2] }',
  "pub(super) struct Locale { pub id: &'static str, pub table: usize, pub symbols: usize, pub systems: &'static [(&'static str, usize)] }",
  'pub(super) static STRINGS: &[&str] = &[',
  ...strings.map(text => `    ${rustString(text)},`),
  '];',
  'pub(super) static TABLES: &[Table] = &[',
  ...tables.map(
    table =>
      `    Table { per: ${JSON.stringify(table.per)}, units: &[\n${table.entries
        .map(
          entry =>
            `        Unit { id: ${rustString(entry.id)}, patterns: ${JSON.stringify(entry.patterns)}, per: ${JSON.stringify(entry.per)} },`
        )
        .join('\n')}\n    ] },`
  ),
  '];',
  'pub(super) static SYMBOLS: &[Symbols] = &[',
  ...symbols.map(
    symbol =>
      `    Symbols { exponent: ${symbol.exponent}, percent: ${JSON.stringify(symbol.percent)}, decimal: ${symbol.decimal}, group: ${symbol.group}, minus: ${JSON.stringify(symbol.minus)}, plus: ${JSON.stringify(symbol.plus)} },`
  ),
  '];',
  'pub(super) static LOCALES: &[Locale] = &[',
  ...locales
    .sort((left, right) => {
      if (left.locale < right.locale) return -1
      if (left.locale > right.locale) return 1
      return 0
    })
    .map(
      locale =>
        `    Locale { id: ${rustString(locale.locale)}, table: ${locale.table}, symbols: ${locale.defaults}, systems: &[${locale.systems.map(([name, id]) => `(${rustString(name)}, ${id})`).join(', ')}] },`
    ),
  '];',
  ''
]

const writeOrCompare = async (path, content) => {
  if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')) !== content) throw new Error(`Generated locale source is stale: ${path}`)
  } else {
    await writeFile(path, content)
  }
}
await writeOrCompare(
  fileURLToPath(new URL('../packages/dioxus/src/content/unit_locales_data.rs', import.meta.url)),
  rows.join('\n')
)
if (!license) throw new Error('The CLDR archive did not include its license')
await writeOrCompare(
  fileURLToPath(new URL('../packages/dioxus/LOCALE_NOTICES.md', import.meta.url)),
  `# Locale Data Notices\n\nThe generated unit patterns use [Unicode CLDR 49.0.0](${source}).\n` +
    'Number symbols and reference fixtures derive from the Unicode ICU data bundled with Node.\n' +
    'ICU4X and Unicode locale data retain the Unicode-3.0 license.\n\n' +
    license
)
process.stdout.write(
  `${process.argv.includes('--check') ? 'Checked' : 'Generated'} unit patterns for ${locales.length} locales (${tables.length} shared tables, ${strings.length} shared strings).\n`
)
