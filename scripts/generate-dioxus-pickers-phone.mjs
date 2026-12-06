// Generates the phone numbering-plan data bundled by the lumen-dioxus crate.
//
// The data mirrors the `libphonenumber-js/max` metadata that `@santi020k/lumen-core` uses for the
// React, Astro, and Elements phone inputs, so the dependency-free Rust engine in
// packages/dioxus/src/pickers/phone_engine.rs formats and validates numbers the same way.
// Country display names and picker order come from `Intl.DisplayNames('en')` and
// `Intl.Collator('en')`, which is what the React picker shows with its default locale.
//
// Outputs packages/dioxus/src/pickers/phone_data.rs. Pass --check to fail when it is stale.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const outputPath = join(root, 'packages/dioxus/src/pickers/phone_data.rs')
const noticesPath = join(root, 'packages/dioxus/PHONE_NOTICES.md')
const check = process.argv.includes('--check')
const requireFromCore = createRequire(join(root, 'packages/core/package.json'))
const metadataPath = requireFromCore.resolve('libphonenumber-js/metadata.max.json')
const metadataPackagePath = requireFromCore.resolve('libphonenumber-js/package.json')
const metadata = JSON.parse(await readFile(metadataPath, 'utf8'))
const metadataPackage = JSON.parse(await readFile(metadataPackagePath, 'utf8'))
// The engine matches input of at most 63 characters with 64-bit position sets, so every pattern
// must be bounded well below that.
const maximumPatternMatchLength = 40

// Positions in the compressed `libphonenumber-js` metadata (version 4 layout).
const field = {
  callingCode: 0,
  formats: 4,
  iddPrefix: 1,
  leadingDigits: 10,
  nationalPattern: 2,
  nationalPrefix: 5,
  nationalPrefixFormattingRule: 6,
  nationalPrefixForParsing: 7,
  nationalPrefixOptional: 9,
  nationalPrefixTransformRule: 8,
  possibleLengths: 3,
  types: 11
}

const formatField = {
  internationalFormat: 5,
  leadingDigits: 2,
  nationalPrefixFormattingRule: 3,
  nationalPrefixOptional: 4,
  pattern: 0,
  template: 1
}

/** Adds every length in `right` to every length in `left`. */
const addLengths = (left, right) => {
  const sums = new Set()

  for (const leftLength of left) {
    for (const rightLength of right) {
      // Stop growing past the limit; one oversized length is enough to reject the pattern.
      sums.add(Math.min(leftLength + rightLength, maximumPatternMatchLength + 1))
    }
  }

  return sums
}

const isDigit = character => character !== undefined && character >= '0' && character <= '9'

/**
 * Validates that a pattern only uses the regular-expression subset the Rust engine implements
 * (literals, `\d`, classes, groups, alternation, `$`, and bounded quantifiers) and computes its
 * capture-group count and the exact set of input lengths it can match.
 */
class PatternAnalyzer {
  constructor(pattern, context) {
    this.pattern = pattern

    this.context = context

    this.position = 0

    this.groups = 0
  }

  fail(message) {
    assert.fail(`${this.context}: ${message} in ${JSON.stringify(this.pattern)}`)
  }

  peek(offset = 0) {
    return this.pattern[this.position + offset]
  }

  analyze() {
    const lengths = this.alternation(0)

    if (this.position !== this.pattern.length) this.fail('unbalanced parenthesis')

    if (Math.max(...lengths) > maximumPatternMatchLength) this.fail('can match more than the supported input length')

    return { groups: this.groups, lengths }
  }

  number() {
    const start = this.position

    while (isDigit(this.peek())) this.position += 1

    if (start === this.position) this.fail('expected a number')

    return Number(this.pattern.slice(start, this.position))
  }

  classMember() {
    const character = this.peek()

    if (character === '\\') {
      if (this.peek(1) !== 'd') this.fail('unsupported class escape')

      this.position += 2

      return
    }

    if (!isDigit(character)) this.fail(`unsupported class member ${character}`)

    this.position += 1

    if (this.peek() === '-' && this.peek(1) !== ']') {
      if (!isDigit(this.peek(1))) this.fail('unsupported class range')

      this.position += 2
    }
  }

  characterClass() {
    this.position += 1

    if (this.peek() === '^') this.fail('negated classes are not used by the metadata')

    while (this.peek() !== ']') {
      if (this.peek() === undefined) this.fail('unterminated class')

      this.classMember()
    }

    this.position += 1
  }

  alternation(depth) {
    if (depth > 32) this.fail('nesting is too deep')

    const lengths = this.sequence(depth)

    while (this.peek() === '|') {
      this.position += 1

      for (const length of this.sequence(depth)) lengths.add(length)
    }

    return lengths
  }

  sequence(depth) {
    let lengths = new Set([0])

    while (this.position < this.pattern.length && this.peek() !== '|' && this.peek() !== ')') {
      lengths = addLengths(lengths, this.quantified(depth))
    }

    return lengths
  }

  bounds() {
    this.position += 1

    const minimum = this.number()
    let maximum = minimum

    if (this.peek() === ',') {
      this.position += 1

      if (this.peek() === '}') this.fail('unbounded quantifiers are not supported')

      maximum = this.number()
    }

    if (this.peek() !== '}') this.fail('unterminated quantifier')

    if (maximum < minimum || maximum > maximumPatternMatchLength) this.fail('unsupported quantifier bounds')

    this.position += 1

    return { maximum, minimum }
  }

  quantified(depth) {
    const atomLengths = this.atom(depth)
    const quantifier = this.peek()

    if (quantifier === '*' || quantifier === '+') this.fail('unbounded quantifiers are not supported')

    if (quantifier === '?') {
      this.position += 1

      return new Set([0, ...atomLengths])
    }

    if (quantifier !== '{') return atomLengths

    const { maximum, minimum } = this.bounds()
    const lengths = new Set()
    let repeated = new Set([0])

    for (let count = 0; count <= maximum; count += 1) {
      if (count >= minimum) for (const length of repeated) lengths.add(length)

      repeated = addLengths(repeated, atomLengths)
    }

    return lengths
  }

  group(depth) {
    this.position += 1

    if (this.pattern.startsWith('?:', this.position)) {
      this.position += 2
    } else if (this.peek() === '?') {
      this.fail('only non-capturing (?:...) group modifiers are supported')
    } else {
      this.groups += 1
    }

    const lengths = this.alternation(depth + 1)

    if (this.peek() !== ')') this.fail('unterminated group')

    this.position += 1

    return lengths
  }

  atom(depth) {
    const character = this.peek()

    if (character === '(') return this.group(depth)

    if (character === '[') {
      this.characterClass()

      return new Set([1])
    }

    if (character === '\\' && this.peek(1) !== 'd') this.fail('only the \\d escape is supported')

    if (character === '\\' || isDigit(character)) {
      this.position += character === '\\' ? 2 : 1

      return new Set([1])
    }

    if (character !== '$') this.fail(`unsupported character ${character}`)

    this.position += 1

    return new Set([0])
  }
}

const analyzePattern = (pattern, context) => new PatternAnalyzer(pattern, context).analyze()
// Format patterns must be a sequence of capture groups so templates map one group to `$n`.
const formatPatternShape = /^(?:\((?:\\d|\[[0-9-]+\]|\d)(?:\{\d+(?:,\d+)?\})?\))+$/u
const templateShape = /^[\d $().\-/]*$/u

const validateTemplate = (template, groups, context) => {
  assert.match(template.replaceAll(/\$\d/gu, ''), templateShape, `${context}: unsupported template ${template}`)

  for (const reference of template.matchAll(/\$(\d)/gu)) {
    assert.ok(
      Number(reference[1]) >= 1 && Number(reference[1]) <= groups,
      `${context}: ${template} references a missing group`
    )
  }
}

const regionEntries = Object.entries(metadata.countries).sort(([left], [right]) => (left < right ? -1 : 1))
const nonGeographicEntries = Object.entries(metadata.nonGeographic).sort(([left], [right]) => (left < right ? -1 : 1))

const describeFormat = (format, formatContext) => {
  const pattern = format[formatField.pattern]

  assert.match(pattern, formatPatternShape, `${formatContext}: unsupported format pattern ${pattern}`)

  const { groups } = analyzePattern(pattern, formatContext)
  const template = format[formatField.template]
  const internationalFormat = format[formatField.internationalFormat] || ''
  const nationalPrefixFormattingRule = format[formatField.nationalPrefixFormattingRule] || ''
  const leadingDigits = format[formatField.leadingDigits] || []

  validateTemplate(template, groups, formatContext)

  if (internationalFormat) validateTemplate(internationalFormat, groups, formatContext)

  if (nationalPrefixFormattingRule) {
    assert.match(
      nationalPrefixFormattingRule,
      /^[\d ()-]*\$1[\d ()-]*$/u,
      `${formatContext}: unsupported national prefix formatting rule`
    )
  }

  for (const leadingPattern of leadingDigits) analyzePattern(leadingPattern, formatContext)

  return {
    internationalFormat,
    leadingDigits,
    nationalPrefixFormattingRule,
    nationalPrefixOptional: Boolean(format[formatField.nationalPrefixOptional]),
    pattern,
    template
  }
}

// Regions sharing a calling code read their formats from the main region, and the engine assumes
// formatting rules live on each format rather than on the region.
const validateRegionFormats = (regionCode, data, context) => {
  const ownFormats = data[field.formats]

  assert.ok(
    !data[field.nationalPrefixFormattingRule],
    `${context}: region-wide national prefix formatting rules are not supported`
  )

  assert.ok(!data[field.nationalPrefixOptional], `${context}: region-wide optional national prefixes are not supported`)

  if (ownFormats === undefined || ownFormats === 0) return []

  assert.ok(Array.isArray(ownFormats) && ownFormats.length > 0, `${context}: formats must be a non-empty list`)

  const mainRegion = metadata.country_calling_codes[data[field.callingCode]]?.[0]

  assert.ok(
    regionCode === '001' || mainRegion === regionCode,
    `${context}: only the main region of a calling code may define formats`
  )

  return ownFormats.map((format, index) => describeFormat(format, `${context} format ${index}`))
}

// `libphonenumber-js` checks a type's possible lengths before its pattern. Every type pattern only
// matches lengths it lists, so the engine checks the patterns alone.
const describeTypes = (data, possibleLengths, context) => {
  const types = (data[field.types] || [])
    .filter(type => Array.isArray(type) && type[0])
    .map(([pattern, typeLengths]) => {
      const { lengths } = analyzePattern(pattern, `${context} type`)
      const allowedLengths = typeLengths || possibleLengths

      assert.ok(Array.isArray(allowedLengths) && allowedLengths.length > 0, `${context}: empty type lengths`)

      for (const length of lengths) {
        assert.ok(
          allowedLengths.includes(length),
          `${context}: type pattern ${pattern} matches ${length} digits outside its possible lengths`
        )
      }

      return pattern
    })

  assert.ok(types.length > 0, `${context}: the max metadata always lists number types`)

  return types
}

const describeTransformRule = (data, context) => {
  const transformRule = data[field.nationalPrefixTransformRule] || ''

  if (!transformRule) return ''

  const { groups } = analyzePattern(data[field.nationalPrefixForParsing], context)

  assert.match(transformRule, /^(?:\d|\$\d)+$/u, `${context}: unsupported transform rule`)

  validateTemplate(transformRule, groups, context)

  return transformRule
}

const describeRegion = (regionCode, data) => {
  const context = `Region ${regionCode}`
  const callingCode = data[field.callingCode]
  const possibleLengths = data[field.possibleLengths]
  const optionalPattern = index => data[index] || ''

  assert.match(callingCode, /^[1-9]\d{0,2}$/u, `${context}: unexpected calling code`)

  assert.ok(Array.isArray(possibleLengths) && possibleLengths.length > 0, `${context}: missing possible lengths`)

  const patterns = [field.nationalPattern, field.iddPrefix, field.nationalPrefixForParsing, field.leadingDigits]
    .map(optionalPattern)
    .filter(Boolean)

  for (const pattern of patterns) analyzePattern(pattern, context)

  return {
    callingCode,
    formats: validateRegionFormats(regionCode, data, context),
    iddPrefix: optionalPattern(field.iddPrefix),
    leadingDigits: optionalPattern(field.leadingDigits),
    nationalPattern: data[field.nationalPattern],
    nationalPrefix: optionalPattern(field.nationalPrefix),
    nationalPrefixForParsing: optionalPattern(field.nationalPrefixForParsing),
    nationalPrefixTransformRule: describeTransformRule(data, context),
    possibleLengths,
    regionCode,
    types: describeTypes(data, possibleLengths, context)
  }
}

const regions = regionEntries.map(([regionCode, data]) => describeRegion(regionCode, data))

const nonGeographicRegions = nonGeographicEntries.map(([callingCode, data]) => {
  assert.equal(data[field.callingCode], callingCode)

  return describeRegion('001', data)
})

const callingCodes = Object.entries(metadata.country_calling_codes).sort(([left], [right]) => (left < right ? -1 : 1))

for (const [callingCode, regionCodes] of callingCodes) {
  for (const regionCode of regionCodes) {
    assert.equal(
      metadata.countries[regionCode]?.[field.callingCode],
      callingCode,
      `Calling code ${callingCode} lists ${regionCode}`
    )
  }
}

const displayNames = new Intl.DisplayNames('en', { type: 'region' })
const collator = new Intl.Collator('en')

const countries = regions
  .map(({ callingCode, regionCode }) => {
    assert.match(regionCode, /^[A-Z]{2}$/u, `Unexpected region code ${regionCode}`)

    return { callingCode: `+${callingCode}`, displayName: displayNames.of(regionCode) ?? regionCode, regionCode }
  })
  .sort((left, right) => collator.compare(left.displayName, right.displayName))

// Rust literal helpers. Patterns become raw strings; everything else is a plain string.
const isControlCharacter = character => character.codePointAt(0) < 0x20 || character.codePointAt(0) === 0x7f

const rustString = value => {
  assert.ok(![...value].some(isControlCharacter), `Unsupported control character in ${value}`)

  return `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`
}

const rustPattern = value => {
  if (!value.includes('\\')) return rustString(value)

  assert.ok(!value.includes('"'), `Unsupported quote in pattern ${value}`)

  return `r"${value}"`
}

// Long patterns that several regions share (mostly North American and British Crown dependency
// number types) are emitted once as constants.
const patternUses = new Map()

const countPattern = pattern => {
  if (pattern.length >= 24) patternUses.set(pattern, (patternUses.get(pattern) ?? 0) + 1)
}

for (const region of [...regions, ...nonGeographicRegions]) {
  countPattern(region.nationalPattern)

  for (const type of region.types) countPattern(type)
}

const sharedPatterns = new Map(
  [...patternUses].filter(([, uses]) => uses > 1).map(([pattern], index) => [pattern, `P${index}`])
)

const patternLiteral = pattern => sharedPatterns.get(pattern) ?? rustPattern(pattern)
const lengthsLiteral = lengths => `&[${lengths.join(', ')}]`

const formatLiteral = format =>
  [
    'F(',
    [
      rustPattern(format.pattern),
      rustString(format.template),
      `&[${format.leadingDigits.map(rustPattern).join(', ')}]`,
      rustString(format.nationalPrefixFormattingRule),
      String(format.nationalPrefixOptional),
      rustString(format.internationalFormat)
    ].join(', '),
    ')'
  ].join('')

const regionLiteral = region => {
  const formats = region.formats.length ? `&[\n    ${region.formats.map(formatLiteral).join(',\n    ')},\n]` : '&[]'

  const types = `&[${region.types.map(patternLiteral).join(', ')}]`

  return `R(${[
    rustString(region.regionCode),
    rustString(region.callingCode),
    rustPattern(region.iddPrefix),
    patternLiteral(region.nationalPattern),
    lengthsLiteral(region.possibleLengths),
    rustString(region.nationalPrefix),
    rustPattern(region.nationalPrefixForParsing),
    rustString(region.nationalPrefixTransformRule),
    rustPattern(region.leadingDigits),
    formats,
    types
  ].join(', ')}),`
}

const lines = [
  `// Generated by scripts/generate-dioxus-pickers-phone.mjs from libphonenumber-js ${metadataPackage.version} (max metadata); do not edit.`,
  '// libphonenumber-js is MIT-licensed; see PHONE_NOTICES.md.',
  '// Run `pnpm run generate:dioxus-pickers-phone` after upgrading libphonenumber-js.',
  '// cspell:disable',
  '',
  'use super::phone_engine::{PhoneFormat as F, PhoneInputCountry, PhoneRegion as R};',
  '',
  "const fn c(region_code: &'static str, calling_code: &'static str, display_name: &'static str) -> PhoneInputCountry {",
  '    PhoneInputCountry { region_code, calling_code, display_name }',
  '}',
  '',
  "/// Every supported country in picker order: English display names sorted with `Intl.Collator('en')`.",
  'pub(crate) static COUNTRIES: &[PhoneInputCountry] = &[',
  ...countries.map(
    country =>
      `    c(${[rustString(country.regionCode), rustString(country.callingCode), rustString(country.displayName)].join(
        ', '
      )}),`
  ),
  '];',
  '',
  ...[...sharedPatterns].map(([pattern, name]) => `const ${name}: &str = ${rustPattern(pattern)};`),
  '',
  '/// Numbering plans sorted by region code. Regions that share a calling code take their formats',
  '/// from the main region of that code, so their format list is empty.',
  'pub(crate) static REGIONS: &[R] = &[',
  ...regions.map(regionLiteral),
  '];',
  '',
  '/// Non-geographic numbering plans (for example `+800`), sorted by calling code.',
  'pub(crate) static NON_GEOGRAPHIC: &[R] = &[',
  ...nonGeographicRegions.map(regionLiteral),
  '];',
  '',
  '/// Regions for each geographic calling code, sorted by calling code. The first region is the main one.',
  'pub(crate) static CALLING_CODES: &[(&str, &[&str])] = &[',
  ...callingCodes.map(
    ([callingCode, regionCodes]) => `    (${rustString(callingCode)}, &[${regionCodes.map(rustString).join(', ')}]),`
  ),
  '];',
  ''
]

const content = lines.join('\n')

const phoneLicense = await readFile(join(metadataPackagePath, '..', 'LICENSE'), 'utf8')

const notices = `# Phone metadata notices

The generated \`src/pickers/phone_data.rs\` comes from libphonenumber-js ${metadataPackage.version}
(max metadata), pinned by the Lumen workspace lockfile.
Source: https://github.com/catamphetamine/libphonenumber-js

Regenerate with \`pnpm run generate:dioxus-pickers-phone\` after upgrading libphonenumber-js.

## MIT license

${phoneLicense.trim()}
`

for (const [path, expected] of [
  [outputPath, content],
  [noticesPath, notices]
]) {
  if (check) {
    const current = await readFile(path, 'utf8').catch(() => '')

    if (current !== expected) {
      process.stderr.write(`${path.slice(root.length)} is stale. Run \`pnpm run generate:dioxus-pickers-phone\`.\n`)

      process.exitCode = 1
    }
  } else {
    await writeFile(path, expected)
  }
}

process.stdout.write(
  `${check ? 'Checked' : 'Generated'} Dioxus phone data for ${countries.length} countries (${Buffer.byteLength(content)} bytes).\n`
)
