// Readers for the lumen-dioxus reference (packages/dioxus/docs/components/*.md) and crate sources.
//
// generate-dioxus-docs.mjs, check-dioxus-coverage.mjs, and the MCP snapshot generator share these
// readers, so the compiled documentation examples, the crate README index, catalog coverage, and the
// MCP Dioxus contracts read the same files the same way. Every reader is a linear line or character
// scan, because the files are library input.
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

export const dioxusRepositoryUrl = 'https://github.com/santi020k/lumen/blob/main'
export const dioxusReferenceUrl = `${dioxusRepositoryUrl}/packages/dioxus/docs/components`

/** GitHub's anchor for a bare PascalCase heading. */
export const dioxusAnchor = name => name.toLowerCase()

/** Link to a component's section in the reference file, as the crate README index writes it. */
export const dioxusReferenceLink = (file, name) => `${dioxusReferenceUrl}/${file}#${dioxusAnchor(name)}`

const sectionNamePattern = /^[A-Z][A-Za-z0-9]*$/u

const headingPrefixLength = line => {
  if (line.startsWith('### ')) return 4

  return line.startsWith('## ') ? 3 : 0
}

/**
 * Reads a `##` or `###` heading. Returns a new component section for a bare PascalCase name,
 * null for any other heading (which ends the current section), and undefined for other lines.
 */
const readSectionHeading = line => {
  const length = headingPrefixLength(line)

  if (!length) return

  const name = line.slice(length).trim()

  return sectionNamePattern.test(name) ? { blocks: [], example: undefined, name } : null
}

const isListItem = line => line.startsWith('- ') || line.startsWith('* ')

/** Closes the open paragraph, list item, or table and appends it to the current container. */
const closeBlock = state => {
  if (state.block && state.container) state.container.blocks.push(state.block)

  state.block = undefined
}

const openBlock = (state, type, line) => {
  closeBlock(state)

  state.block = { lines: [line], type }
}

/** Adds one prose line outside code fences to the open block, following Markdown's block rules. */
const readTextLine = (state, line) => {
  if (state.comment) {
    if (line.includes('-->')) state.comment = false

    return
  }

  if (!line.trim()) {
    closeBlock(state)

    return
  }

  if (line.startsWith('<!--')) {
    closeBlock(state)

    state.comment = !line.includes('-->')

    return
  }

  if (line.startsWith('# ')) {
    closeBlock(state)

    return
  }

  if (line.trimStart().startsWith('|')) {
    if (state.block?.type === 'table') state.block.lines.push(line)
    else openBlock(state, 'table', line)

    return
  }

  if (isListItem(line)) {
    openBlock(state, 'list', line.slice(2))

    return
  }

  // Following lines continue a paragraph or list item until a blank line, as in Markdown.
  if (state.block?.type === 'list' || state.block?.type === 'paragraph') {
    state.block.lines.push(line)

    return
  }

  openBlock(state, 'paragraph', line)
}

const closeFence = (state, fence) => {
  const text = fence.lines.join('\n').trimEnd()
  const section = state.current
  const example = fence.capture && section !== undefined && section.example === undefined

  if (example) section.example = text

  state.container?.blocks.push({ example, info: fence.info, text, type: 'code' })
}

const openFence = (state, line) => {
  closeBlock(state)

  const info = line.trim().slice(3).trim()

  state.fence = { capture: line.trim() === '```rust', info, lines: [] }
}

const readHeading = (state, heading) => {
  closeBlock(state)

  state.comment = false

  state.current = heading ?? undefined

  state.container = state.current

  if (heading) state.sections.push(heading)
}

/**
 * Splits a reference file with one line scan into its preamble blocks (before the first section) and
 * `{ name, example, blocks }` sections. `example` is the first ```rust block of the section.
 */
export const parseReference = source => {
  const preamble = { blocks: [] }

  const state = {
    block: undefined,
    comment: false,
    container: preamble,
    current: undefined,
    fence: undefined,
    sections: []
  }

  for (const line of source.split('\n')) {
    if (state.fence) {
      if (line.trim() === '```') {
        closeFence(state, state.fence)

        state.fence = undefined
      } else {
        state.fence.lines.push(line)
      }

      continue
    }

    if (line.startsWith('```')) {
      openFence(state, line)

      continue
    }

    const heading = readSectionHeading(line)

    if (heading === undefined) readTextLine(state, line)
    else readHeading(state, heading)
  }

  if (state.fence) throw new Error('Unterminated code fence.')

  closeBlock(state)

  return { preamble: preamble.blocks, sections: state.sections }
}

/** Splits a reference file into `{ name, example }` sections with a line scan. */
export const parseSections = source => parseReference(source).sections

/** The `# Title` of a reference file. */
export const readReferenceTitle = (source, file) => {
  const line = source.split('\n').find(candidate => candidate.startsWith('# '))

  if (!line) throw new Error(`${file} must start with a "# Title" heading.`)

  return line.slice(2).trim()
}

/** Prefixes every non-blank line of `code`. */
export const indentCode = (code, prefix) =>
  code
    .split('\n')
    .map(line => (line.trim() ? `${prefix}${line}` : ''))
    .join('\n')

/** Wraps a section example, a component body ending in `rsx!`, as a complete Rust component. */
export const presentableExample = example =>
  [
    'use dioxus::prelude::*;',
    'use lumen_dioxus::prelude::*;',
    '',
    '#[component]',
    'fn Example() -> Element {',
    indentCode(example, '    '),
    '}'
  ].join('\n')

/** Splits one Markdown table row into trimmed cells with a linear scan. `\|` stays inside a cell. */
export const splitTableRow = line => {
  let text = line.trim()

  if (text.startsWith('|')) text = text.slice(1)

  if (text.endsWith('|') && !text.endsWith('\\|')) text = text.slice(0, -1)

  const cells = []
  let cell = ''

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (character === '\\' && text[index + 1] === '|') {
      cell += '|'

      index += 1
    } else if (character === '|') {
      cells.push(cell.trim())

      cell = ''
    } else {
      cell += character
    }
  }

  cells.push(cell.trim())

  return cells
}

/** A delimiter cell such as `---`, `:--`, or `:-:`. */
const isDelimiterCell = cell => {
  let dashes = 0

  for (let index = 0; index < cell.length; index += 1) {
    const character = cell[index]

    if (character === '-') dashes += 1
    else if (character !== ':' || (index !== 0 && index !== cell.length - 1)) return false
  }

  return dashes > 0
}

/** Parses table lines into `{ header, rows }`, or undefined when the second line is not a delimiter row. */
export const parseMarkdownTable = lines => {
  const [headerLine, delimiterLine, ...rowLines] = lines

  if (headerLine === undefined || delimiterLine === undefined) return

  if (!splitTableRow(delimiterLine).every(isDelimiterCell)) return

  return { header: splitTableRow(headerLine), rows: rowLines.map(splitTableRow) }
}

/** Removes the backticks around a cell that is exactly one code span, such as `` `Option<String>` ``. */
export const unwrapCodeSpan = cell =>
  cell.length > 1 && cell.startsWith('`') && cell.indexOf('`', 1) === cell.length - 1 ? cell.slice(1, -1) : cell

/** Markdown text of a block: paragraphs and list items unwrap to one line; tables and code stay verbatim. */
export const blockText = block => {
  if (block.type === 'code') return `\`\`\`${block.info}\n${block.text}\n\`\`\``

  if (block.type === 'table') return block.lines.map(line => line.trim()).join('\n')

  return block.lines.map(line => line.trim()).join(' ')
}

const tableOf = block => (block.type === 'table' ? parseMarkdownTable(block.lines) : undefined)

const columnIndex = (header, names) => header.findIndex(cell => names.includes(cell.toLowerCase()))

/** Maps a `| Prop | Type | Default | Description |` table (or `Notes` column) to prop records. */
export const tableProps = table => {
  const name = columnIndex(table.header, ['prop'])
  const type = columnIndex(table.header, ['type'])
  const defaultValue = columnIndex(table.header, ['default'])
  const description = columnIndex(table.header, ['description', 'notes'])
  const cell = (row, index) => (index < 0 ? '' : (row[index] ?? ''))

  return table.rows.map(row => ({
    default: unwrapCodeSpan(cell(row, defaultValue)),
    description: cell(row, description),
    name: unwrapCodeSpan(cell(row, name)),
    type: unwrapCodeSpan(cell(row, type))
  }))
}

const rendererNotePrefixes = ['Renderer notes', 'Renders identically', 'Identical on every renderer']

const isRendererNote = text => rendererNotePrefixes.some(prefix => text.startsWith(prefix))

/**
 * Describes a section for agents: the first paragraph, the component's own props (the first `Prop`
 * table), renderer notes (paragraphs that start with "Renderer notes" or "Renders identically", and
 * the list items under one that ends with a colon), and every other block in order as `notes`.
 */
export const describeSection = section => {
  const descriptionBlock = section.blocks.find(block => block.type === 'paragraph')

  const propsBlock = section.blocks.find(block => tableOf(block)?.header[0]?.toLowerCase() === 'prop')
  const propsTable = propsBlock ? tableOf(propsBlock) : undefined
  const notes = []
  const rendererNotes = []
  let rendererList = false

  for (const block of section.blocks) {
    if (block === descriptionBlock || block === propsBlock || (block.type === 'code' && block.example)) continue

    const text = blockText(block)

    if (block.type === 'list') {
      ;(rendererList ? rendererNotes : notes).push(text)

      continue
    }

    rendererList = false

    if (block.type === 'paragraph' && isRendererNote(text)) {
      rendererNotes.push(text)

      rendererList = text.endsWith(':')
    } else {
      notes.push(text)
    }
  }

  return {
    description: descriptionBlock ? blockText(descriptionBlock) : '',
    example: section.example,
    name: section.name,
    notes,
    props: propsTable ? tableProps(propsTable) : [],
    rendererNotes
  }
}

/** Finds the first table in a parsed Markdown file whose first header cell is `firstHeader`. */
export const findReferenceTable = (reference, firstHeader) => {
  for (const block of [...reference.preamble, ...reference.sections.flatMap(section => section.blocks)]) {
    const table = tableOf(block)

    if (table?.header[0] === firstHeader) return table
  }
}

/** Every `.rs` file under a directory, recursively. */
export const rustFiles = async directory => {
  const entries = await readdir(directory, { withFileTypes: true })

  const nested = await Promise.all(
    entries.map(entry => {
      const path = join(directory, entry.name)

      if (entry.isDirectory()) return rustFiles(path)

      return entry.name.endsWith('.rs') ? [path] : []
    })
  )

  return nested.flat()
}

/** Skips one run of whitespace, a line comment, or an attribute; returns the unchanged cursor otherwise. */
const skipTrivia = (source, cursor) => {
  let next = cursor

  while (next < source.length && /\s/u.test(source[next])) next += 1

  if (source.startsWith('//', next)) {
    const end = source.indexOf('\n', next)

    return end < 0 ? source.length : end + 1
  }

  if (source.startsWith('#[', next)) {
    const end = source.indexOf(']', next)

    return end < 0 ? source.length : end + 1
  }

  return next
}

const readIdentifier = (source, cursor) => {
  let end = cursor

  while (end < source.length && /[A-Za-z0-9_]/u.test(source[end])) end += 1

  return source.slice(cursor, end)
}

/** Names of `#[component]` functions, read with a linear scan rather than a regular expression. */
export const componentNames = source => {
  const names = new Set()
  const marker = '#[component]'
  let index = source.indexOf(marker)

  while (index >= 0) {
    let cursor = index + marker.length

    // Skip whitespace, doc comments, and further attributes between the marker and `pub fn`.
    for (let next = skipTrivia(source, cursor); next !== cursor; next = skipTrivia(source, cursor)) {
      cursor = next
    }

    if (source.startsWith('pub fn ', cursor)) {
      const name = readIdentifier(source, cursor + 'pub fn '.length)

      if (name) names.add(name)
    }

    index = source.indexOf(marker, cursor + 1)
  }

  return names
}
