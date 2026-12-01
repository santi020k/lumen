// Generates the English CLDR tables that lumen-dioxus uses to format numbers without `Intl`.
//
// Source: the ICU data bundled with Node. Every table comes from `Intl.NumberFormat` output for the
// `en` locale, so the Rust port matches what `formatLumenNumber` renders in a browser or on Node:
// - currencies: every three-letter code ICU knows (digits, symbols, spacing, and plural names);
// - units: every sanctioned unit, its short, narrow, and long patterns, and the pattern it uses as
//   the denominator of an `X-per-Y` unit, plus the `X-per-Y` units whose CLDR patterns differ from
//   that composition;
// - compact notation suffixes.
//
// Usage: node scripts/generate-dioxus-content-number-data.mjs [output.rs]
// cspell:words CLDR
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptName = 'scripts/generate-dioxus-content-number-data.mjs'
const here = dirname(fileURLToPath(import.meta.url))
const check = process.argv.includes('--check')
const outputArgument = process.argv.slice(2).find(argument => !argument.startsWith('--'))
const outputPath = resolve(outputArgument ?? resolve(here, '../packages/dioxus/src/content/number_format_data.rs'))
const locale = 'en'
const widths = ['short', 'narrow', 'long']
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const noBreakSpace = '\u00a0'

const fail = message => {
  throw new Error(message)
}

const compareText = (left, right) => {
  if (left < right) return -1

  return left > right ? 1 : 0
}

// Control, spacing, and other invisible characters, which the Rust source writes as escapes.
const invisibleRanges = [
  [0x00, 0x1f],
  [0x7f, 0xa0],
  [0x2000, 0x200f],
  [0x2028, 0x202f],
  [0x205f, 0x206f],
  [0xfeff, 0xfeff]
]

const rustCharacter = character => {
  const code = character.codePointAt(0)

  if (character === '"' || character === '\\') return `\\${character}`

  return invisibleRanges.some(([first, last]) => code >= first && code <= last)
    ? `\\u{${code.toString(16)}}`
    : character
}

const rustString = text => `"${[...text].map(rustCharacter).join('')}"`
const parts = (options, value) => new Intl.NumberFormat(locale, options).formatToParts(value)

// ---------------------------------------------------------------------------------------------
// Currencies

const currencyPrefix = (code, currencyDisplay) => {
  const formatted = parts({ currency: code, currencyDisplay, style: 'currency' }, 1)

  if (formatted[0]?.type !== 'currency') fail(`${code} ${currencyDisplay}: the symbol is not a prefix`)

  const spaced = formatted[1]?.type === 'literal'

  if (spaced && formatted[1].value !== noBreakSpace) fail(`${code} ${currencyDisplay}: unexpected spacing`)

  if (formatted[spaced ? 2 : 1]?.type !== 'integer') fail(`${code} ${currencyDisplay}: unexpected layout`)

  return { spaced, symbol: formatted[0].value }
}

const currencyName = (code, value) => {
  const formatted = parts(
    { currency: code, currencyDisplay: 'name', maximumFractionDigits: 0, style: 'currency' },
    value
  )
  const layout = formatted.map(part => part.type).join(',')

  if (layout !== 'integer,literal,currency' || formatted[1].value !== ' ')
    fail(`${code}: unexpected name layout ${layout}`)

  return formatted[2].value
}

const currencies = []

for (const first of letters) {
  for (const second of letters) {
    for (const third of letters) {
      const code = first + second + third
      const digits = new Intl.NumberFormat(locale, { currency: code, style: 'currency' }).resolvedOptions()
        .maximumFractionDigits
      const symbol = currencyPrefix(code, 'symbol')
      const narrow = currencyPrefix(code, 'narrowSymbol')
      const codeDisplay = currencyPrefix(code, 'code')
      const one = currencyName(code, 1)
      const other = currencyName(code, 2)

      if (codeDisplay.symbol !== code || !codeDisplay.spaced) fail(`${code}: unexpected code display`)

      const isDefault =
        digits === 2 &&
        symbol.symbol === code &&
        symbol.spaced &&
        narrow.symbol === code &&
        narrow.spaced &&
        one === code &&
        other === code

      if (!isDefault) currencies.push({ code, digits, narrow, one, other, symbol })
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Units

// Compact notation reads the CLDR unit patterns. In other notations ICU formats a unit whose
// numerator is `percent` with the plain percent pattern unless the display is long; that rule is
// checked below and applied in Rust.
const unitPattern = (unit, unitDisplay, value, notation = 'compact') => {
  const formatted = parts({ maximumFractionDigits: 0, notation, style: 'unit', unit, unitDisplay }, value)
  const numbers = formatted.filter(part => part.type !== 'literal' && part.type !== 'unit')

  if (numbers.length !== 1 || numbers[0].type !== 'integer') fail(`${unit} ${unitDisplay}: unexpected layout`)

  return formatted.map(part => (part.type === 'integer' ? '{0}' : part.value)).join('')
}

const checkPercentPattern = unit => {
  for (const unitDisplay of widths) {
    for (const value of [1, 2]) {
      const usesPercentPattern = unitDisplay !== 'long' && (unit === 'percent' || unit.startsWith('percent-per-'))
      const expected = usesPercentPattern ? '{0}%' : unitPattern(unit, unitDisplay, value)

      if (unitPattern(unit, unitDisplay, value, 'standard') !== expected)
        fail(`${unit} ${unitDisplay}: unexpected standard pattern`)
    }
  }
}

const unitPatterns = unit => {
  checkPercentPattern(unit)

  return widths.map(width => [unitPattern(unit, width, 1), unitPattern(unit, width, 2)])
}

const isValidUnit = unit => {
  try {
    return new Intl.NumberFormat(locale, { style: 'unit', unit }).resolvedOptions().unit === unit
  } catch {
    return false
  }
}

const simpleUnits = [...Intl.supportedValuesOf('unit')].sort(compareText)
const simplePatterns = new Map(simpleUnits.map(unit => [unit, unitPatterns(unit)]))
const compoundPatterns = new Map()
const invalidCompounds = []

for (const numerator of simpleUnits) {
  for (const denominator of simpleUnits) {
    const unit = `${numerator}-per-${denominator}`

    if (isValidUnit(unit)) compoundPatterns.set(unit, unitPatterns(unit))
    else invalidCompounds.push(unit)
  }
}

// The pattern `actual` would use for the denominator if it wraps `numeratorPattern`.
const perCandidate = (actual, numeratorPattern) => {
  const index = actual.indexOf(numeratorPattern)

  return index < 0 ? undefined : `${actual.slice(0, index)}{0}${actual.slice(index + numeratorPattern.length)}`
}

// The denominator pattern ICU applies to most numerators: the most common one wins, and every
// compound unit that disagrees with it is listed explicitly.
const perPatterns = new Map()

for (const denominator of simpleUnits) {
  const perWidth = widths.map((_, widthIndex) => {
    const counts = new Map()

    for (const numerator of simpleUnits) {
      const actual = compoundPatterns.get(`${numerator}-per-${denominator}`)

      if (actual === undefined) continue

      const numeratorPattern = simplePatterns.get(numerator)[widthIndex]
      const candidates = [0, 1].map(plural => perCandidate(actual[widthIndex][plural], numeratorPattern[plural]))

      if (candidates[0] !== undefined && candidates[0] === candidates[1]) {
        counts.set(candidates[0], (counts.get(candidates[0]) ?? 0) + 1)
      }
    }

    const ranked = [...counts].sort((left, right) => right[1] - left[1] || compareText(left[0], right[0]))

    return ranked[0]?.[0] ?? fail(`${denominator}: no per pattern`)
  })

  perPatterns.set(denominator, perWidth)
}

const composed = (numerator, denominator) =>
  widths.map((_, widthIndex) => {
    const per = perPatterns.get(denominator)[widthIndex]

    return simplePatterns.get(numerator)[widthIndex].map(pattern => per.replace('{0}', () => pattern))
  })

const compoundExceptions = []

for (const numerator of simpleUnits) {
  for (const denominator of simpleUnits) {
    const unit = `${numerator}-per-${denominator}`
    const actual = compoundPatterns.get(unit)

    if (actual === undefined) continue

    if (JSON.stringify(actual) !== JSON.stringify(composed(numerator, denominator))) {
      compoundExceptions.push({ patterns: actual, unit })
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Compact notation

const compactSuffix = (compactDisplay, exponent, options = {}) => {
  const formatted = parts({ compactDisplay, notation: 'compact', ...options }, 10 ** exponent)
  const index = formatted.findIndex(part => part.type === 'compact')

  if (index < 0) fail(`10^${exponent}: no compact part`)

  const literal = formatted[index - 1]?.type === 'literal' ? formatted[index - 1].value : ''

  return literal + formatted[index].value
}

const compactSuffixes = compactDisplay =>
  [3, 6, 9, 12].map(exponent => {
    const suffix = compactSuffix(compactDisplay, exponent)

    // Each suffix covers three magnitudes, and the largest one also covers every magnitude above it.
    for (const shift of [1, 2]) {
      if (compactSuffix(compactDisplay, exponent + shift) !== suffix) fail(`10^${exponent + shift}: unexpected suffix`)
    }

    return suffix
  })

const compactShort = compactSuffixes('short')
const compactLong = compactSuffixes('long')

if (compactSuffix('short', 15) !== compactShort[3] || compactSuffix('long', 15) !== compactLong[3]) {
  fail('Compact notation has a suffix above trillions')
}

// Currency compact patterns have no long form in English: both displays use the short suffix.
for (const compactDisplay of ['short', 'long']) {
  if (compactSuffix(compactDisplay, 3, { currency: 'USD', style: 'currency' }) !== compactShort[0]) {
    fail(`Currency compact ${compactDisplay}: unexpected suffix`)
  }
}

// ---------------------------------------------------------------------------------------------
// Output

const patternPair = pair => `[${pair.map(rustString).join(', ')}]`
const patternTable = table => `[${table.map(patternPair).join(', ')}]`

const lines = [
  '// cspell:disable',
  `// Generated by ${scriptName} from Node's ICU ${process.versions.icu} (CLDR ${process.versions.cldr}); do not edit.`,
  '//! English (`en`) CLDR data for `number_format`, read from `Intl.NumberFormat`.',
  '',
  '/// Display data for a currency code that ICU knows. Codes not listed here display as the code',
  '/// itself, with two fraction digits.',
  'pub(super) struct Currency {',
  '    /// Uppercase ISO 4217 code. `CURRENCIES` is sorted by it.',
  "    pub(super) code: &'static str,",
  '    /// Default fraction digits.',
  '    pub(super) digits: u8,',
  '    /// Text for the `symbol` display.',
  "    pub(super) symbol: &'static str,",
  '    /// Whether a no-break space separates `symbol` from the number.',
  '    pub(super) symbol_spaced: bool,',
  '    /// Text for the `narrowSymbol` display.',
  "    pub(super) narrow: &'static str,",
  '    /// Whether a no-break space separates `narrow` from the number.',
  '    pub(super) narrow_spaced: bool,',
  '    /// Name for the plural category `one`, as in "1 US dollar".',
  "    pub(super) one: &'static str,",
  '    /// Name for the plural category `other`, as in "2 US dollars".',
  "    pub(super) other: &'static str,",
  '}',
  '',
  '/// A sanctioned simple unit.',
  'pub(super) struct Unit {',
  '    /// Unit identifier. `UNITS` is sorted by it.',
  "    pub(super) id: &'static str,",
  '    /// `[one, other]` patterns for the short, narrow, and long displays; `{0}` marks the number.',
  "    pub(super) patterns: [[&'static str; 2]; 3],",
  '    /// Short, narrow, and long patterns for `X-per-<id>`; `{0}` marks the pattern of `X`.',
  "    pub(super) per: [&'static str; 3],",
  '}',
  '',
  '/// An `X-per-Y` unit whose CLDR patterns differ from composing `X` with the `per` pattern of `Y`.',
  'pub(super) struct CompoundUnit {',
  '    /// Unit identifier. `COMPOUND_UNITS` is sorted by it.',
  "    pub(super) id: &'static str,",
  '    /// `[one, other]` patterns for the short, narrow, and long displays; `{0}` marks the number.',
  "    pub(super) patterns: [[&'static str; 2]; 3],",
  '}',
  '',
  '/// Compact short suffixes for thousands, millions, billions, and trillions.',
  `pub(super) const COMPACT_SHORT: [&str; 4] = [${compactShort.map(rustString).join(', ')}];`,
  '',
  '/// Compact long suffixes for thousands, millions, billions, and trillions.',
  `pub(super) const COMPACT_LONG: [&str; 4] = [${compactLong.map(rustString).join(', ')}];`,
  '',
  '/// Currencies whose display differs from the bare code with two fraction digits.',
  'pub(super) static CURRENCIES: &[Currency] = &[',
  ...currencies.map(
    currency =>
      `    Currency { code: ${rustString(currency.code)}, digits: ${currency.digits}, ` +
      `symbol: ${rustString(currency.symbol.symbol)}, symbol_spaced: ${currency.symbol.spaced}, ` +
      `narrow: ${rustString(currency.narrow.symbol)}, narrow_spaced: ${currency.narrow.spaced}, ` +
      `one: ${rustString(currency.one)}, other: ${rustString(currency.other)} },`
  ),
  '];',
  '',
  '/// Every sanctioned simple unit.',
  'pub(super) static UNITS: &[Unit] = &[',
  ...simpleUnits.map(
    unit =>
      `    Unit { id: ${rustString(unit)}, patterns: ${patternTable(simplePatterns.get(unit))}, ` +
      `per: [${perPatterns.get(unit).map(rustString).join(', ')}] },`
  ),
  '];',
  '',
  '/// `X-per-Y` units with their own CLDR patterns.',
  'pub(super) static COMPOUND_UNITS: &[CompoundUnit] = &[',
  ...compoundExceptions
    .sort((left, right) => compareText(left.unit, right.unit))
    .map(({ patterns, unit }) => `    CompoundUnit { id: ${rustString(unit)}, patterns: ${patternTable(patterns)} },`),
  '];',
  ''
]

if (invalidCompounds.length > 0) fail(`Unexpected invalid compound units: ${invalidCompounds.join(', ')}`)

const output = lines.join('\n')

if (check) {
  const current = await readFile(outputPath, 'utf8').catch(() => '')

  if (current === output) {
    process.stdout.write(
      `Checked ${currencies.length} currencies, ${simpleUnits.length} units, ${compoundExceptions.length} compound units.\n`
    )
  } else {
    process.stderr.write(`${outputPath} is stale. Run \`pnpm run generate:dioxus-content-number-data\` with Node 22.\n`)

    process.exitCode = 1
  }
} else {
  await mkdir(dirname(outputPath), { recursive: true })

  await writeFile(outputPath, output)

  process.stdout.write(
    `${
      `Wrote ${outputPath}: ${currencies.length} currencies, ${simpleUnits.length} units, ` +
      `${compoundExceptions.length} compound units.`
    }\n`
  )
}
