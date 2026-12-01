// Generates the WorldMap country data bundled by the lumen-dioxus crate.
//
// Country paths are rebuilt from maps/world-map.source.json with the shared geometry helpers and
// the settings of scripts/generate-world-map-data.mjs, then compared field by field with
// packages/core/src/world-map-data.generated.ts, so every adapter ships the same geometry. Each
// entry also carries its path's bounding box: the Rust WorldMap fits highlighted countries from it
// because Dioxus Native has no DOM to measure.
//
// Outputs packages/dioxus/src/data/world_map/countries.rs.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { projectRing, quantize, ringsToPathData } from './lib/world-map-geometry.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const check = process.argv.includes('--check')
const sourceFile = 'maps/world-map.source.json'
const coreFile = 'packages/core/src/world-map-data.generated.ts'
const outputFile = 'packages/dioxus/src/data/world_map/countries.rs'
// Same values as scripts/generate-world-map-data.mjs. The comparison with the core data below
// fails if they drift apart.
const SIMPLIFY_TOLERANCE = 0.75
const COORDINATE_DECIMALS = 1
// Path coordinates use at most four decimals, so bounds keep four to drop subtraction noise.
const BOUNDS_DECIMALS = 4

const buildCountry = country => {
  const [labelLongitude, labelLatitude] = country.label
  const label = projectRing([[labelLongitude, labelLatitude]], { decimals: COORDINATE_DECIMALS }).at(0)

  if (!label) throw new Error(`${sourceFile}: country ${country.id} has no projected label coordinate.`)

  const rings = country.polygons.flatMap(polygon =>
    polygon.map(ring =>
      projectRing(ring, {
        decimals: COORDINATE_DECIMALS,
        tolerance: SIMPLIFY_TOLERANCE
      })
    )
  )

  const path = ringsToPathData(rings)

  if (!path) throw new Error(`${sourceFile}: country ${country.id} produced no path geometry.`)

  return { id: country.id, labelX: label.x, labelY: label.y, name: country.name, path }
}

// A forward-only reader for one line of the core module. It uses indexOf and startsWith instead
// of regular expressions, so its cost stays linear in the line length.
const createReader = (text, context) => {
  let index = 0

  const fail = message => {
    throw new Error(`${context}: ${message} at column ${index + 1}.`)
  }

  const expect = expected => {
    if (!text.startsWith(expected, index)) fail(`expected ${JSON.stringify(expected)}`)

    index += expected.length
  }

  const until = terminator => {
    const end = text.indexOf(terminator, index)

    if (end < 0) fail(`missing ${JSON.stringify(terminator)}`)

    const value = text.slice(index, end)

    index = end + terminator.length

    return value
  }

  // Reads the body of a template literal written by escapeTemplateLiteral in
  // scripts/generate-world-map-data.mjs, which escapes only \, ` and ${.
  const templateLiteral = () => {
    let value = ''

    while (index < text.length) {
      const character = text[index]

      if (character === '`') {
        index += 1

        return value
      }

      if (character === '\\') index += 1

      value += text[index] ?? ''

      index += 1
    }

    return fail('unterminated template literal')
  }

  const rest = () => text.slice(index)

  return { expect, rest, templateLiteral, until }
}

const parseNumber = (text, context) => {
  const value = Number(text)

  if (text.trim() === '' || !Number.isFinite(value))
    throw new Error(`${context}: expected a number, found ${JSON.stringify(text)}.`)

  return value
}

const parseCoreCountry = (line, lineNumber) => {
  const context = `${coreFile}:${lineNumber}`
  const reader = createReader(line, context)

  reader.expect("  { id: '")

  const id = reader.until("', labelX: ")
  const labelX = parseNumber(reader.until(', labelY: '), context)
  const labelY = parseNumber(reader.until(', name: `'), context)
  const name = reader.templateLiteral()

  reader.expect(", path: '")

  const path = reader.until("' }")
  const rest = reader.rest()

  if (rest !== '' && rest !== ',')
    throw new Error(`${context}: unexpected text ${JSON.stringify(rest)} after the country.`)

  return { id, labelX, labelY, name, path }
}

const parseCoreCountries = text =>
  text
    .split('\n')
    .map((line, index) => ({ line, lineNumber: index + 1 }))
    .filter(({ line }) => line.startsWith('  { id: '))
    .map(({ line, lineNumber }) => parseCoreCountry(line, lineNumber))

const assertSameCountries = (built, core) => {
  if (built.length !== core.length) {
    throw new Error(
      `${coreFile} has ${core.length} countries but ${sourceFile} builds ${built.length}. Run 'pnpm run generate:world-map-data'.`
    )
  }

  for (const [index, country] of built.entries()) {
    const coreCountry = core[index]

    for (const field of ['id', 'name', 'labelX', 'labelY', 'path']) {
      if (country[field] !== coreCountry[field]) {
        throw new Error(
          `${coreFile} entry ${index + 1} (${coreCountry.id}) has a different ${field} than ${sourceFile} builds. Run 'pnpm run generate:world-map-data'.`
        )
      }
    }
  }
}

const isPathCommand = character => character === 'M' || character === 'L' || character === 'Z'

// Path data written by ringsToPathData: absolute M and L commands with one "x y" pair each, and Z.
const pathBounds = (path, id) => {
  const fail = (message, index) => {
    throw new Error(`Country ${id}: ${message} at path offset ${index}.`)
  }

  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  let index = 0

  if (!path.startsWith('M')) fail('path must start with M', 0)

  while (index < path.length) {
    const command = path[index]

    if (!isPathCommand(command))
      fail(`unsupported path command ${JSON.stringify(command)}; expected absolute M, L, or Z`, index)

    if (command === 'Z') {
      index += 1

      continue
    }

    let end = index + 1

    while (end < path.length && !isPathCommand(path[end])) end += 1

    const pair = path.slice(index + 1, end).split(' ')

    if (pair.length !== 2) fail(`expected one "x y" pair after ${command}`, index)

    const [x, y] = pair.map(value => {
      const number = Number(value)

      if (String(number) !== value) fail(`malformed coordinate ${JSON.stringify(value)}`, index)

      return number
    })

    minX = Math.min(minX, x)

    minY = Math.min(minY, y)

    maxX = Math.max(maxX, x)

    maxY = Math.max(maxY, y)

    index = end
  }

  if (!path.endsWith('Z')) fail('path must end with Z', path.length)

  if (![minX, minY, maxX, maxY].every(Number.isFinite)) fail('path has no coordinates', 0)

  return [minX, minY, quantize(maxX - minX, BOUNDS_DECIMALS), quantize(maxY - minY, BOUNDS_DECIMALS)]
}

const rustFloat = value => {
  if (!Number.isFinite(value)) throw new TypeError(`Expected a finite number, received ${value}.`)

  const text = String(value)

  if (text.includes('e')) throw new Error(`Refusing to write ${text} in exponent form.`)

  return text.includes('.') ? text : `${text}.0`
}

const rustString = value => {
  if (!value.isWellFormed()) throw new Error(`Unpaired surrogate in ${JSON.stringify(value)}.`)

  let escaped = ''

  for (const character of value) {
    const code = character.codePointAt(0)

    if (character === '\\' || character === '"') {
      escaped += `\\${character}`
    } else if (code < 0x20 || code === 0x7f) {
      escaped += `\\u{${code.toString(16)}}`
    } else {
      escaped += character
    }
  }

  return `"${escaped}"`
}

const renderCountry = country => {
  const label = [country.labelX, country.labelY].map(rustFloat).join(', ')
  const bounds = pathBounds(country.path, country.id).map(rustFloat).join(', ')

  return `    country(${rustString(country.id)}, ${rustString(country.name)}, [${label}], [${bounds}], ${rustString(country.path)}),`
}

const header = `//! \`WorldMap\` country geometry for the lumen-dioxus crate.
//!
//! Generated by \`node scripts/generate-dioxus-data-world-map.mjs\`. Do not edit by hand.
//!
//! Source: \`maps/world-map.source.json\`, built from Natural Earth 1:50m Admin 0 Countries
//! (public domain). See \`maps/README.md\` for provenance, projection, and precision notes. Ids,
//! names, labels, and paths match \`packages/core/src/world-map-data.generated.ts\` exactly.

use std::borrow::Cow;

use super::model::{WorldMapBounds, WorldMapCountry};

/// Builds one entry: id, English name, label anchor \`[x, y]\`, path bounds
/// \`[x, y, width, height]\`, and SVG path data, all in \`viewBox\` units.
const fn country(
    id: &'static str,
    name: &'static str,
    label: [f64; 2],
    bounds: [f64; 4],
    path: &'static str,
) -> WorldMapCountry {
    let [label_x, label_y] = label;
    let [x, y, width, height] = bounds;

    WorldMapCountry {
        id: Cow::Borrowed(id),
        name: Cow::Borrowed(name),
        path: Cow::Borrowed(path),
        label_x,
        label_y,
        bounds: WorldMapBounds { x, y, width, height },
    }
}

/// Every bundled country, in the order of the source dataset.
pub(crate) static WORLD_MAP_COUNTRY_DATA: &[WorldMapCountry] = &[
`

const main = async () => {
  const source = JSON.parse(await readFile(join(root, sourceFile), 'utf8'))

  if (!Array.isArray(source.countries) || source.countries.length === 0) {
    throw new TypeError(`Expected a non-empty "countries" array in ${sourceFile}.`)
  }

  const countries = source.countries.map(buildCountry)
  const ids = new Set(countries.map(country => country.id))

  if (ids.size !== countries.length) throw new Error(`${sourceFile} has duplicate country ids.`)

  assertSameCountries(countries, parseCoreCountries(await readFile(join(root, coreFile), 'utf8')))

  const output = `${header}${countries.map(renderCountry).join('\n')}\n];\n`
  const outputPath = join(root, outputFile)

  if (check) {
    const current = await readFile(outputPath, 'utf8').catch(() => '')

    if (current !== output) {
      process.stderr.write(`${outputFile} is stale. Run \`node scripts/generate-dioxus-data-world-map.mjs\`.\n`)

      process.exitCode = 1

      return
    }
  } else {
    await mkdir(dirname(outputPath), { recursive: true })

    await writeFile(outputPath, output)
  }

  process.stdout.write(`${check ? 'Checked' : 'Wrote'} ${countries.length} lumen-dioxus world map countries.\n`)
}

await main()
