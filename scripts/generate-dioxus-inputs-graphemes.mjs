// Generates packages/dioxus/src/inputs/character_count_grapheme_data.rs: the Unicode grapheme
// cluster break classes that lumen-dioxus CharacterCount needs to count user-perceived characters
// like `Intl.Segmenter` (UAX #29 extended grapheme clusters, including the GB9c Indic conjunct
// rule). Classes come from Unicode property escapes and from probing `Intl.Segmenter` itself, so
// the table follows the Unicode version of the Node.js ICU that runs this script. The script
// re-implements the segmentation rules and checks them against `Intl.Segmenter` before writing.
// Usage: node scripts/generate-dioxus-inputs-graphemes.mjs [output.rs]
// cspell:words jamo Kirat virama
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const check = process.argv.includes('--check')

const outPath =
  process.argv.slice(2).find(argument => !argument.startsWith('--')) ??
  'packages/dioxus/src/inputs/character_count_grapheme_data.rs'

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
const maxCodePoint = 0x10ffff
// Class names match the Rust `GraphemeClass` variants.
const Other = 'Other'
const controlPattern = /^[\p{Cc}\p{Zl}\p{Zp}\p{Cf}]$/u
const unassignedIgnorablePattern = /^(?=\p{Cn})\p{Default_Ignorable_Code_Point}$/u
const extendPattern = /^[\p{Grapheme_Extend}\p{Emoji_Modifier}]$/u
const pictographicPattern = /^\p{Extended_Pictographic}$/u
const ka = 'क'
const virama = '्'

const hangulJamo = [
  ['L', 0x1100, 0x115f],
  ['L', 0xa960, 0xa97c],
  ['V', 0x1160, 0x11a7],
  ['V', 0xd7b0, 0xd7c6],
  ['T', 0x11a8, 0x11ff],
  ['T', 0xd7cb, 0xd7fb]
]

const fixedClasses = new Map([
  [0x0a, 'Lf'],
  [0x0d, 'Cr'],
  [0x200d, 'Zwj']
])

const countSegments = text => {
  let count = 0

  for (const segment of segmenter.segment(text)) {
    if (segment) count++
  }

  return count
}

const isSurrogate = codePoint => codePoint >= 0xd800 && codePoint <= 0xdfff
const char = codePoint => String.fromCodePoint(codePoint)
const matches = (pattern, codePoint) => pattern.test(char(codePoint))
const joinsAll = (...parts) => countSegments(parts.join('')) === 1

const isControl = codePoint => matches(controlPattern, codePoint) || matches(unassignedIgnorablePattern, codePoint)

/** The class that Unicode property escapes alone decide. */
const propertyClass = codePoint => {
  const fixed = fixedClasses.get(codePoint)

  if (fixed) return fixed

  if (codePoint >= 0x1f1e6 && codePoint <= 0x1f1ff) return 'RegionalIndicator'

  if (matches(extendPattern, codePoint)) return 'Extend'

  if (isControl(codePoint)) return 'Control'

  return matches(pictographicPattern, codePoint) ? 'Pictographic' : Other
}

/**
 * Prepend (GB9b) and SpacingMark (GB9a) have no property escape: probe the segmenter. Prepended
 * concatenation marks are format characters, so Control candidates are probed too.
 */
const probedMarkClass = (name, text) => {
  if (name === Other && joinsAll('a', text)) return 'SpacingMark'

  return joinsAll(text, 'a') ? 'Prepend' : name
}

/**
 * Code points outside the Hangul blocks that join like Hangul jamo (Unicode 16 gave the Kirat Rai
 * vowel signs GCB=V), classified with the leading and trailing jamo probes.
 */
const probedJamoClass = text => {
  if (!joinsAll(text, text)) return Other

  const afterLeading = joinsAll('ᄀ', text)
  const beforeTrailing = joinsAll(text, 'ᆨ')

  if (afterLeading && beforeTrailing) return 'V'

  if (afterLeading) return 'L'

  return beforeTrailing ? 'T' : Other
}

/** GB9c Indic conjunct classes: a linker joins two consonants; InCB=Extend may sit between. */
const probedConjunctClass = (name, text) => {
  if (name === Other) return joinsAll(ka, virama, text) ? 'Consonant' : Other

  if (name !== 'Extend') return name

  if (joinsAll(ka, text, ka)) return 'Linker'

  return joinsAll(ka, virama, text, ka) ? 'ExtendConjunct' : name
}

const classify = codePoint => {
  const text = char(codePoint)
  let name = propertyClass(codePoint)

  if (name === Other || name === 'Control') name = probedMarkClass(name, text)

  if (name === Other) name = probedJamoClass(text)

  return probedConjunctClass(name, text)
}

const classes = new Array(maxCodePoint + 1).fill(Other)

for (let codePoint = 0; codePoint <= maxCodePoint; codePoint++) {
  if (!isSurrogate(codePoint)) classes[codePoint] = classify(codePoint)
}

for (const [name, start, end] of hangulJamo) {
  for (let codePoint = start; codePoint <= end; codePoint++) classes[codePoint] = name
}

if (!joinsAll(ka, virama, '\u200D', ka)) throw new Error('ZWJ is expected to be InCB=Extend')

const classOf = codePoint => {
  if (codePoint >= 0xac00 && codePoint <= 0xd7a3) return (codePoint - 0xac00) % 28 === 0 ? 'Lv' : 'Lvt'

  return classes[codePoint]
}

// The same rules as `count_graphemes` in character_count_graphemes.rs.
const controls = new Set(['Control', 'Cr', 'Lf'])
const extenders = new Set(['Extend', 'ExtendConjunct', 'Linker', 'SpacingMark', 'Zwj'])
const emojiExtenders = new Set(['Extend', 'ExtendConjunct', 'Linker'])
const conjunctExtenders = new Set(['ExtendConjunct', 'Zwj'])
const hangulPairs = new Set(['L:L', 'L:Lv', 'L:Lvt', 'L:V', 'Lv:T', 'Lv:V', 'Lvt:T', 'T:T', 'V:T', 'V:V'])

const joinsSequence = (previous, current, { conjunct, emoji, regional }) =>
  (conjunct === 'linker' && current === 'Consonant') ||
  (emoji === 'zwj' && current === 'Pictographic') ||
  (previous === 'RegionalIndicator' && current === 'RegionalIndicator' && regional % 2 === 1)

const joins = (previous, current, state) => {
  if (previous === 'Cr' && current === 'Lf') return true

  if (controls.has(previous) || controls.has(current)) return false

  if (hangulPairs.has(`${previous}:${current}`) || extenders.has(current) || previous === 'Prepend') return true

  return joinsSequence(previous, current, state)
}

const nextConjunct = (current, conjunct) => {
  if (current === 'Consonant') return 'consonant'

  if (current === 'Linker') return conjunct === 'none' ? 'none' : 'linker'

  return conjunctExtenders.has(current) ? conjunct : 'none'
}

const nextEmoji = (current, emoji) => {
  if (current === 'Pictographic') return 'pictographic'

  if (emoji !== 'pictographic') return 'none'

  if (emojiExtenders.has(current)) return 'pictographic'

  return current === 'Zwj' ? 'zwj' : 'none'
}

const countClusters = text => {
  let count = 0
  let previous
  let state = { conjunct: 'none', emoji: 'none', regional: 0 }

  for (const character of text) {
    const current = classOf(character.codePointAt(0))

    if (previous === undefined || !joins(previous, current, state)) count++

    state = {
      conjunct: nextConjunct(current, state.conjunct),
      emoji: nextEmoji(current, state.emoji),
      regional: current === 'RegionalIndicator' ? state.regional + 1 : 0
    }

    previous = current
  }

  return count
}

const describe = text => [...text].map(character => character.codePointAt(0).toString(16)).join(' ')

const verify = text => {
  if (countClusters(text) !== countSegments(text)) {
    throw new Error(`Rule mismatch for [${describe(text)}]: ${countClusters(text)} vs ${countSegments(text)}`)
  }
}

// Verification: up to 40 code points per class, mixed into random strings.
const samples = new Map()

for (let codePoint = 0; codePoint <= maxCodePoint; codePoint++) {
  const name = isSurrogate(codePoint) ? undefined : classOf(codePoint)
  const list = samples.get(name) ?? []

  if (name && list.length < 40) samples.set(name, [...list, codePoint])
}

let seed = 20_261_201

const random = () => {
  seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648

  return seed / 2_147_483_648
}

const pool = [...samples.values()].flat()
const randomCount = 400_000

for (let index = 0; index < randomCount; index++) {
  const length = 1 + Math.floor(random() * 6)
  let text = ''

  for (let position = 0; position < length; position++) text += char(pool[Math.floor(random() * pool.length)])

  verify(text)
}

for (let codePoint = 0; codePoint <= maxCodePoint; codePoint++) {
  if (isSurrogate(codePoint)) continue

  const text = char(codePoint)

  verify(`a${text}`)

  verify(`${text}a`)

  verify(`${text}${text}`)
}

const ranges = []

for (let codePoint = 0; codePoint <= maxCodePoint; codePoint++) {
  const name = isSurrogate(codePoint) ? Other : classes[codePoint]
  const last = ranges.at(-1)

  if (last?.name === name && last.end === codePoint - 1) last.end = codePoint
  else ranges.push({ end: codePoint, name, start: codePoint })
}

const entries = ranges.filter(range => range.name !== Other)
const hex = value => `0x${value.toString(16).toUpperCase()}`
const formatRange = range => `(${hex(range.start)}, ${hex(range.end)}, ${range.name})`
const perLine = 3
const lines = []

for (let index = 0; index < entries.length; index += perLine) {
  lines.push(
    `    ${entries
      .slice(index, index + perLine)
      .map(formatRange)
      .join(', ')},`
  )
}

const source = `//! Grapheme cluster break classes for \`CharacterCount\`, generated by
//! \`scripts/generate-dioxus-inputs-graphemes.mjs\` from Unicode ${process.versions.unicode} (the ICU in
//! Node.js). Do not edit; run the script instead.
// cspell:disable

use super::character_count_graphemes::GraphemeClass::{
    self, Consonant, Control, Cr, Extend, ExtendConjunct, L, Lf, Linker, Pictographic, Prepend,
    RegionalIndicator, SpacingMark, T, V, Zwj,
};

/// Sorted, non-overlapping \`(first, last, class)\` code point ranges. Code points outside them are
/// \`Other\`, except Hangul syllables (U+AC00 to U+D7A3), which are computed.
pub(super) static GRAPHEME_RANGES: &[(u32, u32, GraphemeClass)] = &[
${lines.join('\n')}
];
`

if (check) {
  let current

  try {
    current = readFileSync(resolve(outPath), 'utf8')
  } catch {
    current = ''
  }

  if (current === source) {
    process.stdout.write(
      `Checked ${randomCount} random strings, every code point, and ${entries.length} committed ranges.\n`
    )
  } else {
    process.stderr.write(`${outPath} is stale. Run \`pnpm run generate:dioxus-inputs-graphemes\`.\n`)

    process.exitCode = 1
  }
} else {
  writeFileSync(resolve(outPath), source)

  process.stdout.write(
    `Checked ${randomCount} random strings and every code point; wrote ${entries.length} ranges to ${outPath}\n`
  )
}
