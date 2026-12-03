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

let directory: string
let container: AstroContainer
let Sheet: AstroComponent

const startTag = (html: string, tag: string): string => {
  const start = html.indexOf(`<${tag}`)

  return html.slice(start, html.indexOf('>', start) + 1)
}

const renderSheet = async (props: Record<string, unknown>): Promise<string> =>
  startTag(await container.renderToString(Sheet, { props: { 'aria-label': 'Navigation', ...props } }), 'dialog')

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-sheet-'))

  const filename = new URL('./components/Sheet.astro', import.meta.url).pathname
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const path = join(directory, 'sheet.ts')

  // Stylesheets don't affect markup, and Node can't import them.
  await writeFile(path, code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

  const compiled: unknown = await import(pathToFileURL(path).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error('Expected Sheet to compile to an Astro component.')

  Sheet = component

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('Sheet side', () => {
  it('docks to the inline end by default', async () => {
    const tag = await renderSheet({})

    expect(tag).toContain('class="ui-sheet"')
    expect(tag).not.toContain('ui-sheet--start')
  })

  it('keeps an explicit end side on the default classes', async () => {
    expect(await renderSheet({ side: 'end' })).toContain('class="ui-sheet"')
  })

  it('docks a start sheet to the inline start', async () => {
    const tag = await renderSheet({ id: 'navigation', side: 'start' })

    expect(tag).toContain('class="ui-sheet ui-sheet--start"')
    expect(tag).toMatch(/ data-ui-sheet(?:="")?[ >]/u)
    expect(tag).toContain('id="navigation"')
    expect(tag).not.toContain('side=')
  })

  it('combines the start side with glass and consumer classes', async () => {
    const tag = await renderSheet({ class: 'app-nav', glass: 'subtle', side: 'start' })

    expect(tag).toContain('class="ui-sheet ui-sheet--start ui-sheet--glass ui-glass-subtle app-nav"')
    expect(tag).toContain('data-surface="glass"')
  })
})
