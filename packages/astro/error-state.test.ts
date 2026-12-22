// cspell:words encontrada
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { lumenErrorStateHomeLabel, lumenErrorStateNotFoundDefaults } from '@santi020k/lumen-core'
// Load Icon.astro's full catalog with the other imports, before compiling the fixtures.
import '@santi020k/lumen-core/icons'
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

// ErrorState imports these siblings; each compiles to the file named here.
const siblings = { ButtonLink: 'button-link.ts', Icon: 'icon.ts', Illustration: 'illustration.ts' } as const

let directory: string
let container: AstroContainer
let ErrorState: AstroComponent

/** Compiles a component next to its compiled siblings; stylesheets don't affect markup. */
const compile = async (compiler: CompilerModule, name: string, output: string): Promise<AstroComponent> => {
  const filename = new URL(`./components/${name}.astro`, import.meta.url).pathname
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const path = join(directory, output)
  let source = code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, '')

  for (const [sibling, file] of Object.entries(siblings)) {
    source = source.replaceAll(`'./${sibling}.astro'`, `'./${file}'`).replaceAll(`"./${sibling}.astro"`, `"./${file}"`)
  }

  await writeFile(path, source)

  const compiled: unknown = await import(pathToFileURL(path).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-error-state-'))

  await compile(compiler, 'Icon', siblings.Icon)
  await compile(compiler, 'ButtonLink', siblings.ButtonLink)
  await compile(compiler, 'Illustration', siblings.Illustration)

  ErrorState = await compile(compiler, 'ErrorState', 'error-state.ts')

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('ErrorState not-found', () => {
  it('fills the missing-page copy, icon and link home', async () => {
    const html = await container.renderToString(ErrorState, {
      props: { homeHref: '/', id: 'missing', kind: 'not-found' }
    })

    expect(html).toContain('ui-error-state--not-found')
    expect(html).toContain(
      `<h2 class="ui-error-state__title" data-slot="error-state-title" id="missing-title">${lumenErrorStateNotFoundDefaults.title}</h2>`
    )
    expect(html).toContain(lumenErrorStateNotFoundDefaults.description)
    expect(html).toContain('class="ui-error-state__icon" data-slot="error-state-icon"')
    expect(html).toContain('lucide-file-question-mark')
    expect(html).not.toContain('ui-illustration')

    const actions = html.slice(html.indexOf('data-slot="error-state-actions"'))

    expect(actions).toMatch(/<a\b[^>]*\bhref="\/"/u)
    expect(actions).toContain('ui-button')
    expect(actions).toContain(lumenErrorStateHomeLabel)
  })

  it('localizes the copy, drops an empty description, and keeps the home link first', async () => {
    const html = await container.renderToString(ErrorState, {
      props: {
        description: '',
        headingLevel: 1,
        homeHref: '/es',
        homeLabel: 'Ir al inicio',
        kind: 'not-found',
        title: 'Página no encontrada'
      },
      slots: { actions: '<button type="button">Buscar</button>' }
    })

    expect(html).toMatch(/<h1 class="ui-error-state__title"[^>]*>Página no encontrada<\/h1>/u)
    expect(html).not.toContain('data-slot="error-state-description"')
    expect(html.indexOf('Ir al inicio')).toBeGreaterThan(-1)
    expect(html.indexOf('Ir al inicio')).toBeLessThan(html.indexOf('Buscar'))
  })

  it('drops an unsafe home link and keeps the illustration for the other kinds', async () => {
    const html = await container.renderToString(ErrorState, {
      props: { homeHref: 'javascript:alert(1)', kind: 'offline', title: 'You are offline' }
    })

    expect(html).toContain('ui-error-state--offline')
    expect(html).toContain('ui-illustration')
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('data-slot="error-state-actions"')
    expect(html).not.toContain(lumenErrorStateHomeLabel)
  })
})
