import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, beforeAll, describe, expect, test as it } from 'vitest'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))

// Dependencies first, so each compiled module can import its compiled siblings.
const siblings = [
  'Button',
  'Dialog',
  'DialogBody',
  'DialogClose',
  'DialogHeader',
  'DialogTitle',
  'Kbd',
  'Label',
  'SearchField'
] as const

let directory: string
let container: AstroContainer
let SearchDialog: AstroComponent
let SearchDialogTrigger: AstroComponent

/** Compiles a component next to its compiled siblings; stylesheets don't affect markup. */
const compile = async (compiler: CompilerModule, name: string): Promise<AstroComponent> => {
  const filename = new URL(`./components/${name}.astro`, import.meta.url).pathname
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const path = join(directory, `${name}.ts`)

  await writeFile(
    path,
    code
      .replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, '')
      .replaceAll(
        /\bfrom\s+(['"])\.\/(\w+)\.astro\1/gu,
        (_match, _quote: string, sibling: string) => `from './${sibling}.ts'`
      )
  )

  const compiled: unknown = await import(pathToFileURL(path).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

const startTag = (html: string, tag: string): string => {
  const start = html.indexOf(`<${tag}`)

  return html.slice(start, html.indexOf('>', start) + 1)
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-search-dialog-'))

  for (const name of siblings) await compile(compiler, name)

  SearchDialog = await compile(compiler, 'SearchDialog')

  SearchDialogTrigger = await compile(compiler, 'SearchDialogTrigger')

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('SearchDialog', () => {
  it('renders a labelled modal dialog with a search field, live status, retry and results', async () => {
    const html = await container.renderToString(SearchDialog, { props: { id: 'site-search' } })
    const dialog = startTag(html, 'dialog')

    expect(dialog).toContain('class="ui-dialog ui-search-dialog"')
    expect(dialog).toContain('id="site-search"')
    expect(dialog).toContain('data-ui-dialog')
    expect(dialog).toContain('data-ui-search-dialog')
    expect(dialog).toContain('data-slot="search-dialog"')
    expect(dialog).toContain('data-shortcut')
    expect(dialog).toContain('aria-labelledby="site-search-title"')
    expect(dialog).toContain('data-results-label="Results found: {count}"')
    expect(html).toContain('id="site-search-title"')
    expect(html).toContain('Search this site')
    expect(html).toContain('for="site-search-query"')
    expect(startTag(html, 'input')).toContain('type="search"')
    expect(startTag(html, 'input')).toContain('id="site-search-query"')
    expect(startTag(html, 'input')).toContain('data-slot="search-dialog-field"')
    expect(startTag(html, 'input')).toContain('autofocus')
    expect(startTag(html, 'p')).toContain('role="status"')
    expect(html).toContain('data-slot="search-dialog-retry"')
    expect(html).toMatch(/data-slot="search-dialog-retry"[^>]*hidden|hidden[^>]*data-slot="search-dialog-retry"/u)
    expect(startTag(html, 'ol')).toContain('data-slot="search-dialog-results"')
    expect(html).toContain('data-ui-dialog-close')
  })

  it('renders inline search as a labelled combobox without a modal shortcut or autofocus', async () => {
    const html = await container.renderToString(SearchDialog, {
      props: {
        clearable: true,
        commands: true,
        id: 'guides',
        inline: true,
        labels: { clear: 'Borrar', commands: 'Comandos', minimum: 'Escribe {min} letras' },
        minQueryLength: 2,
        shortcut: 'toggle'
      }
    })

    expect(html).not.toContain('<dialog')
    expect(html).not.toContain('data-shortcut')
    expect(html).not.toContain('autofocus')
    expect(html).toContain('role="search"')
    expect(html).toContain('role="listbox"')
    expect(html).toContain('data-minimum-label="Escribe {min} letras"')
    expect(html).toContain('Borrar')
    expect(html).toContain('Comandos')
    expect(startTag(html, 'input')).toContain('role="combobox"')
    expect(startTag(html, 'input')).toContain('aria-controls="guides-results"')
    expect(startTag(html, 'input')).toContain('aria-expanded="false"')
  })

  it('applies custom labels and turns the shortcut off', async () => {
    const html = await container.renderToString(SearchDialog, {
      props: {
        class: 'docs-search',
        id: 'docs',
        labels: { close: 'Done', field: 'Find a page', results: '{count} pages', title: 'Search docs' },
        shortcut: false
      }
    })
    const dialog = startTag(html, 'dialog')

    expect(dialog).toContain('class="ui-dialog ui-search-dialog docs-search"')
    expect(dialog).not.toContain('data-shortcut')
    expect(dialog).toContain('data-results-label="{count} pages"')
    expect(html).toContain('Search docs')
    expect(html).toContain('Find a page')
    expect(html).toContain('Done')
  })
})

describe('SearchDialogTrigger', () => {
  it('renders a fallback link that names its dialog', async () => {
    const html = await container.renderToString(SearchDialogTrigger, {
      props: { fallbackHref: '/search/', target: 'site-search' }
    })
    const link = startTag(html, 'a')

    expect(link).toContain('href="/search/"')
    expect(link).toContain('class="ui-button ui-button--outline ui-button--default-size ui-search-dialog-trigger"')
    expect(link).toContain('data-slot="search-dialog-trigger"')
    expect(link).toContain('data-ui-search-dialog-trigger="site-search"')
    expect(link).not.toContain('role=')
    expect(html).toContain('<span>Search</span>')
    expect(startTag(html, 'kbd')).toContain('aria-hidden="true"')
    expect(startTag(html, 'kbd')).toContain('data-slot="search-dialog-shortcut"')
  })

  it('names an icon-only link and hides the shortcut hint', async () => {
    const html = await container.renderToString(SearchDialogTrigger, {
      props: { fallbackHref: '/find/', iconOnly: true, label: 'Find', target: 'site-search' },
      slots: { default: '⌕' }
    })

    expect(startTag(html, 'a')).toContain('aria-label="Find"')
    expect(startTag(html, 'a')).toContain('ui-button--icon')
    expect(html).not.toContain('<kbd')
  })

  it('uses a custom label', async () => {
    const html = await container.renderToString(SearchDialogTrigger, {
      props: { fallbackHref: '/find/', label: 'Find', target: 'site-search' }
    })

    expect(html).toContain('<span>Find</span>')
  })
})
