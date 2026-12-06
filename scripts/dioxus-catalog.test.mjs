import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  blockText,
  componentNames,
  describeSection,
  dioxusReferenceLink,
  findReferenceTable,
  parseMarkdownTable,
  parseReference,
  parseSections,
  presentableExample,
  readReferenceTitle,
  splitTableRow,
  unwrapCodeSpan
} from './lib/dioxus-catalog.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const fence = '```'

const reference = [
  '# Foundation components',
  '',
  '<!-- cspell:words usize -->',
  '',
  'Shared renderer notes:',
  '',
  '- Native has no hover',
  '  events.',
  '',
  '## Button',
  '',
  'Runs an action.',
  'It never submits a form.',
  '',
  '| Prop      | Type                 | Default   | Description         |',
  '| --------- | -------------------- | --------- | ------------------- |',
  '| `variant` | `ButtonVariant`      | `Default` | `Default` or `Link` |',
  '| `onclick` | `EventHandler<Ev>`   |           | Click handler       |',
  '',
  `${fence}rust`,
  'rsx! { Button { "Save" } }',
  fence,
  '',
  `${fence}rust`,
  'rsx! { Button { "Second" } }',
  fence,
  '',
  '`ButtonGroupItem` is one item:',
  '',
  '| Prop    | Type     | Default | Notes        |',
  '| ------- | -------- | ------- | ------------ |',
  '| `value` | `String` | `""`    | Item value   |',
  '',
  'Renderer notes and deviations:',
  '',
  '- Focus moves on web only.',
  '- Blitz draws',
  '  no ellipsis.',
  '',
  'Keyboard: Enter activates it.',
  '',
  '## Quick start',
  '',
  'Ignored prose outside a component section.',
  '',
  `${fence}rust`,
  'rsx! { Ignored {} }',
  fence,
  '',
  '### CardHeader',
  '',
  'The title area.',
  '',
  `${fence}toml`,
  '## NotAHeading',
  fence,
  '',
  `${fence}rust`,
  'rsx! { CardHeader {} }',
  fence,
  '',
  'Renders identically on every renderer.'
].join('\n')

test('keeps the sections and first Rust examples the documentation generator compiles', () => {
  const sections = parseSections(reference)

  assert.deepEqual(
    sections.map(section => [section.name, section.example]),
    [
      ['Button', 'rsx! { Button { "Save" } }'],
      ['CardHeader', 'rsx! { CardHeader {} }']
    ]
  )

  assert.equal(readReferenceTitle(reference, 'foundation.md'), 'Foundation components')

  assert.throws(() => readReferenceTitle('## Button\n', 'empty.md'), /must start with/u)
})

test('describes a section: description, own props, notes, and renderer notes', () => {
  const [button, cardHeader] = parseSections(reference).map(describeSection)

  assert.equal(button?.description, 'Runs an action. It never submits a form.')

  assert.deepEqual(button?.props, [
    { default: 'Default', description: '`Default` or `Link`', name: 'variant', type: 'ButtonVariant' },
    { default: '', description: 'Click handler', name: 'onclick', type: 'EventHandler<Ev>' }
  ])

  assert.deepEqual(button?.notes, [
    [`${fence}rust`, 'rsx! { Button { "Second" } }', fence].join('\n'),
    '`ButtonGroupItem` is one item:',
    '| Prop    | Type     | Default | Notes        |\n| ------- | -------- | ------- | ------------ |\n| `value` | `String` | `""`    | Item value   |',
    'Keyboard: Enter activates it.'
  ])

  assert.deepEqual(button?.rendererNotes, [
    'Renderer notes and deviations:',
    'Focus moves on web only.',
    'Blitz draws no ellipsis.'
  ])

  assert.equal(cardHeader?.description, 'The title area.')

  assert.deepEqual(cardHeader?.props, [])

  assert.deepEqual(cardHeader?.notes, [`${fence}toml\n## NotAHeading\n${fence}`])

  assert.deepEqual(cardHeader?.rendererNotes, ['Renders identically on every renderer.'])
})

test('reads the preamble without the title or HTML comments', () => {
  const { preamble } = parseReference(reference)

  assert.deepEqual(
    preamble.map(block => block.type),
    ['paragraph', 'list']
  )

  assert.deepEqual(preamble.map(blockText), ['Shared renderer notes:', 'Native has no hover events.'])

  const multiline = parseReference('# Title\n\n<!--\nHidden.\n-->\nVisible.\n')

  assert.deepEqual(multiline.preamble.map(blockText), ['Visible.'])
})

test('rejects unterminated code fences', () => {
  assert.throws(
    () => parseSections(['## Button', '', `${fence}rust`, 'rsx! {}', ''].join('\n')),
    /Unterminated code fence/u
  )
})

test('splits table rows, keeps escaped pipes, and recognizes delimiter rows', () => {
  assert.deepEqual(splitTableRow('| `a \\| b` | c |'), ['`a | b`', 'c'])

  assert.deepEqual(splitTableRow('a | b'), ['a', 'b'])

  assert.deepEqual(splitTableRow('| trailing escape \\|'), ['trailing escape |'])

  assert.deepEqual(parseMarkdownTable(['| A | B |', '| :-- | --: |', '| 1 | 2 |']), {
    header: ['A', 'B'],
    rows: [['1', '2']]
  })

  assert.equal(parseMarkdownTable(['| A | B |', '| 1 | 2 |']), undefined)

  assert.equal(parseMarkdownTable(['| A |', '| -:- |']), undefined)

  assert.equal(parseMarkdownTable(['| A |']), undefined)
})

test('unwraps only cells that are exactly one code span', () => {
  assert.equal(unwrapCodeSpan('`Option<String>`'), 'Option<String>')

  assert.equal(unwrapCodeSpan('`checked` / `default_checked`'), '`checked` / `default_checked`')

  assert.equal(unwrapCodeSpan('none'), 'none')

  assert.equal(unwrapCodeSpan('`'), '`')
})

test('finds a table by its first header cell anywhere in a file', () => {
  const readme = '# Crate\n\n## Install\n\n| Feature | Default |\n| --- | --- |\n| `icon-names` | Yes |\n'

  assert.deepEqual(findReferenceTable(parseReference(readme), 'Feature')?.rows, [['`icon-names`', 'Yes']])

  assert.equal(findReferenceTable(parseReference(readme), 'Prop'), undefined)
})

test('links sections and wraps examples like the crate README and documentation site', () => {
  assert.equal(
    dioxusReferenceLink('foundation.md', 'CardHeader'),
    'https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#cardheader'
  )

  assert.equal(
    presentableExample(['let a = 1;', '', 'rsx! {}'].join('\n')),
    [
      'use dioxus::prelude::*;',
      'use lumen_dioxus::prelude::*;',
      '',
      '#[component]',
      'fn Example() -> Element {',
      '    let a = 1;',
      '',
      '    rsx! {}',
      '}'
    ].join('\n')
  )
})

test('reads #[component] function names across comments and attributes', () => {
  const source = [
    '#[component]',
    '/// Docs.',
    '#[allow(clippy::all)]',
    'pub fn Button(props: ButtonProps) -> Element {}',
    '#[component]',
    'fn Private() -> Element {}',
    '#[component]'
  ].join('\n')

  assert.deepEqual([...componentNames(source)], ['Button'])
})

test('scans adversarially long input in linear time', () => {
  const inputs = [
    '|'.repeat(200_000),
    `| ${'\\|'.repeat(100_000)}`,
    '## '.repeat(50_000),
    '<!--\n'.repeat(50_000),
    `## Button\n\n${'- item\n'.repeat(50_000)}`,
    `## Button\n\n${'| a | b |\n'.repeat(50_000)}`,
    `${fence}rust\n${'x\n'.repeat(100_000)}${fence}`
  ]

  const started = performance.now()

  for (const input of inputs) {
    const parsed = parseReference(input)

    for (const section of parsed.sections) describeSection(section)
  }

  // A long backtick run opens a fence that never closes, so it is rejected, still in linear time.
  assert.throws(() => parseReference('`'.repeat(200_000)), /Unterminated code fence/u)

  splitTableRow('|'.repeat(200_000))

  unwrapCodeSpan(`\`${'a'.repeat(200_000)}`)

  componentNames('#[component]'.repeat(50_000))

  componentNames(`#[component]${' '.repeat(200_000)}#[`)

  assert.ok(performance.now() - started < 3000)
})

test('every reference section has a description and an example', async () => {
  const directory = join(root, 'packages/dioxus/docs/components')

  for (const file of (await readdir(directory)).filter(name => name.endsWith('.md'))) {
    for (const section of parseSections(await readFile(join(directory, file), 'utf8'))) {
      const described = describeSection(section)

      assert.ok(described.description, `${file}: ${section.name} has no description`)

      assert.ok(described.example?.includes('rsx!'), `${file}: ${section.name} has no rsx! example`)
    }
  }
})
