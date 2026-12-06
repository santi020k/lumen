// Tests for the shared scanner in scripts/lib/inline-whitespace.mjs. They live with the docs because the
// rendered checks use the docs' Astro container and Vitest setup.
import { spawnSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, beforeAll, describe, expect, test as it, test } from 'vitest'

import { findInlineWhitespaceGaps, fixInlineWhitespaceGaps } from '../../../../scripts/lib/inline-whitespace.mjs'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  parse: (source: string) => { ast: unknown }
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' &&
  value !== null &&
  typeof Reflect.get(value, 'parse') === 'function' &&
  typeof Reflect.get(value, 'transform') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

// Astro's own compiler and runtime, resolved through the installed `astro` package.
const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
const repoRoot = fileURLToPath(new URL('../../../..', import.meta.url))

let compiler: CompilerModule
let directory: string | undefined

beforeAll(async () => {
  const loaded: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(loaded)) throw new Error('Expected the Astro compiler to export parse and transform.')
  compiler = loaded
  directory = await mkdtemp(join(tmpdir(), 'lumen-docs-inline-whitespace-'))
})

afterAll(async () => {
  if (directory) await rm(directory, { force: true, recursive: true })
})

const gaps = (source: string) => findInlineWhitespaceGaps(source, compiler.parse(source).ast)
const contexts = (source: string) => gaps(source).map(gap => gap.context)
const fix = (source: string) => fixInlineWhitespaceGaps(source, gaps(source))

/** Keeps the text outside tags. Entities stay encoded; the rendered fixtures have none. */
const textOutsideTags = (html: string): string => {
  let text = ''
  let insideTag = false

  for (const character of html) {
    if (insideTag) insideTag = character !== '>'
    else if (character === '<') insideTag = true
    else text += character
  }

  return text
}

/** Renders a template with Astro 7's default `compressHTML: 'jsx'` and returns its normalized text. */
const renderText = async (source: string, name: string): Promise<string> => {
  const { code } = compiler.transform(source, {
    compact: 'jsx',
    filename: `/docs/${name}.astro`,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const output = join(directory ?? tmpdir(), `${name}.ts`)

  await writeFile(output, code)

  const compiled: unknown = await import(pathToFileURL(output).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  const container = await AstroContainer.create()
  const html = await container.renderToString(component)

  return textOutsideTags(html).replaceAll(/\s+/gu, ' ').trim()
}

describe('findInlineWhitespaceGaps', () => {
  it('finds a line break between prose and a following inline element', () => {
    const source = '<p>\n  this crate. One\n  <code>init</code> call\n</p>'

    expect(gaps(source)).toEqual([{ column: 18, context: 'this crate. One⏎<code>', line: 2, offset: 21 }])
  })

  it('finds a line break between an inline element and the prose after it', () => {
    expect(contexts('<p>\n  <Link href="/x">gpui-ce</Link>\n  is a community fork.\n</p>')).toEqual([
      '</Link>⏎is a community fork.'
    ])
  })

  it('finds gaps inside JSX nested in expressions and fragments', () => {
    const source =
      '---\nconst items = ["a"]\n---\n<ul>{items.map(item => (\n  <li>Use\n    <code>{item}</code></li>\n))}</ul>\n<>Read\n<Link href="/">more</Link></>'

    expect(contexts(source)).toEqual(['Use⏎<code>', 'Read⏎<Link>'])
  })

  it('ignores spaces JSX keeps and punctuation that takes no space', () => {
    const source = [
      '<p>Same line <code>a</code> stays spaced.',
      '  Parentheses (',
      '  <code>b</code>',
      '  ), commas <code>c</code>',
      '  , possessives <code>d</code>',
      '  ’s and bare paths src/',
      '  <code>e</code>',
      '</p>'
    ].join('\n')

    expect(gaps(source)).toEqual([])
  })

  it('treats a spaced slash as a separator', () => {
    expect(contexts('<p><code>a</code> /\n<code>b</code>\n/ <code>c</code></p>')).toEqual(['/⏎<code>', '</code>⏎/'])
  })

  it('ignores explicit spaces, glyphs, gapped rows, slotted content, and literal text', () => {
    const source = [
      "<p>Read the{' '}\n<Link href=\"/\">guide</Link>{' '}\nfirst.</p>",
      '<ButtonLink href="/">Start\n<Icon name="arrow-right" /></ButtonLink>',
      '<Badge><StatusDot tone="success" />\nAll systems normal</Badge>',
      '<ButtonLink href="#bag">Your bag\n<Badge>0</Badge></ButtonLink>',
      '<Button>Copy\n<Fragment slot="copied">Copied</Fragment></Button>',
      '<pre>keep\n<code>raw</code></pre>',
      '<div set:html={html}>Replaced\n<code>x</code></div>',
      '<div>Block siblings\n<section>are fine</section></div>'
    ].join('\n')

    expect(gaps(source)).toEqual([])
  })

  it('handles long, gap-dense, and deeply nested templates', () => {
    const source = [
      `<p>${'word\n'.repeat(50_000)}<code>x</code></p>`,
      '<p>word\n<code>x</code></p>'.repeat(20_000),
      `${'<span>'.repeat(1_000)}a\n<b>b</b>${'</span>'.repeat(1_000)}`
    ].join('')
    const found = gaps(source)

    expect(found).toHaveLength(20_002)
    expect(found.at(-1)?.line).toBe(50_000 + 20_000 + 1)
    expect(gaps(fixInlineWhitespaceGaps(source, found))).toEqual([])
  })
})

describe('fixInlineWhitespaceGaps', () => {
  it('adds the space Astro renders and leaves nothing to fix', async () => {
    const source = [
      '<p>',
      '  This crate. One',
      '  <code>init</code> call, the same markup as',
      '  <a href="/docs/frameworks/react">the React adapter</a>, so',
      '  <code>lumen-gpui</code>',
      '  works with it (or',
      '  <code>gpui-ce</code>).',
      '</p>'
    ].join('\n')
    const fixed = fix(source)

    // Each piece is one rendered text or element, joined with no space between them.
    expect(await renderText(source, 'unfixed')).toBe(
      [
        'This crate. One',
        'init call, the same markup as',
        'the React adapter, so',
        'lumen-gpui',
        'works with it (or',
        'gpui-ce).'
      ].join('')
    )
    expect(fixed).toContain("One{' '}\n  <code>init</code>")
    expect(gaps(fixed)).toEqual([])
    expect(fix(fixed)).toBe(fixed)
    expect(await renderText(fixed, 'fixed')).toBe(
      'This crate. One init call, the same markup as the React adapter, so lumen-gpui works with it (or gpui-ce).'
    )
  })
})

/** Runs the repository checker over one tree and returns what it reports. */
const check = (tree: string) =>
  spawnSync(process.execPath, ['scripts/check-inline-whitespace.mjs', tree], { cwd: repoRoot, encoding: 'utf8' })

test('docs templates keep every space next to an inline element', () => {
  const result = check('apps/docs/src')

  expect(result.stdout).toBe('')
  expect(result.status).toBe(0)
}, 60_000)

// The docs site ships the starter as a download and renders its pages, so its guard lives here.
test('the Astro starter keeps every space next to an inline element', () => {
  const result = check('examples/astro-starter/src')

  expect(result.stdout).toBe('')
  expect(result.status).toBe(0)
}, 60_000)
