import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { lumenDialogFormFailureMessage } from '@santi020k/lumen-core'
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
let DialogForm: AstroComponent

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

  await writeFile(
    path,
    code
      .replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, '')
      .replaceAll(/\bfrom\s+(['"])\.\/Form\.astro\1/gu, "from './form.ts'")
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

  directory = await mkdtemp(join(tmpdir(), 'lumen-dialog-form-'))

  await compile(compiler, 'Form', 'form.ts')

  DialogForm = await compile(compiler, 'DialogForm', 'dialog-form.ts')

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('DialogForm', () => {
  it('renders an enhanced Form that closes its dialog natively by default', async () => {
    const tag = startTag(await container.renderToString(DialogForm, { props: { id: 'rename-form' } }), 'form')

    expect(tag).toContain('class="ui-form ui-dialog-form"')
    expect(tag).toContain('data-ui-form')
    expect(tag).toContain('data-ui-dialog-form')
    expect(tag).toContain('data-slot="dialog-form"')
    expect(tag).toContain('data-status="idle"')
    expect(tag).toContain('method="dialog"')
    expect(tag).toContain(`data-failure-message="${lumenDialogFormFailureMessage}"`)
    expect(tag).toContain('id="rename-form"')
    expect(tag).not.toContain('aria-busy')
  })

  it('keeps a posting method, the failure message and consumer classes', async () => {
    const tag = startTag(
      await container.renderToString(DialogForm, {
        props: {
          action: '/projects/rename',
          class: 'rename',
          failureMessage: 'The project was not renamed.',
          method: 'post'
        }
      }),
      'form'
    )

    expect(tag).toContain('class="ui-form ui-dialog-form rename"')
    expect(tag).toContain('method="post"')
    expect(tag).toContain('action="/projects/rename"')
    expect(tag).toContain('data-failure-message="The project was not renamed."')
  })
})
