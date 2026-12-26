import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { LumenFieldControl } from '@santi020k/lumen-core'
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

/** Pages that use Field the way an application does, since only a page can pass a function child. */
const pages = {
  FunctionChild: `---
import Field from './Field.astro'
const { control, ...props } = Astro.props
---
<Field {...props}>{(attributes) => { control(attributes); return <input {...attributes} type="email" /> }}</Field>`,
  MarkupChild: `---
import Field from './Field.astro'
---
<Field {...Astro.props}><span class="before">@</span><input id="handle" name="handle" /></Field>`
}

let directory: string
let container: AstroContainer
let Form: AstroComponent
let FunctionChild: AstroComponent
let MarkupChild: AstroComponent

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-field-'))

  /** Compiles a component next to its compiled siblings; stylesheets don't affect markup. */
  const compile = async (name: string, source: string): Promise<AstroComponent> => {
    const { code } = compiler.transform(source, {
      compact: false,
      filename: new URL(`./components/${name}.astro`, import.meta.url).pathname,
      internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
      resolvePath: (specifier: string) => specifier
    })
    const path = join(directory, `${name}.ts`)

    await writeFile(
      path,
      code
        .replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, '')
        .replaceAll(/\bfrom\s+(['"])\.\/([A-Za-z]+)\.astro\1/gu, "from './$2.ts'")
    )

    const compiled: unknown = await import(pathToFileURL(path).href)
    const component: unknown =
      typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

    if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

    return component
  }

  // Field imports the other two, so it compiles last.
  for (const name of ['FieldError', 'Label', 'Field']) {
    await compile(name, await readFile(new URL(`./components/${name}.astro`, import.meta.url), 'utf8'))
  }

  Form = await compile('Form', await readFile(new URL('./components/Form.astro', import.meta.url), 'utf8'))
  FunctionChild = await compile('FunctionChild', pages.FunctionChild)
  MarkupChild = await compile('MarkupChild', pages.MarkupChild)

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

const renderField = async (props: Record<string, unknown>) => {
  const received: LumenFieldControl[] = []

  const html = await container.renderToString(FunctionChild, {
    props: {
      ...props,
      control: (attributes: LumenFieldControl) => {
        received.push(attributes)
      }
    }
  })

  return { control: received[0], html, renders: received.length }
}

describe('Field with a label', () => {
  it('wires the label, hint and error to a function child', async () => {
    const { control, html, renders } = await renderField({
      controlId: 'email',
      hint: 'We only use it to sign you in.',
      label: 'Email',
      name: 'email',
      required: true
    })

    expect(renders).toBe(1)
    expect(control).toEqual({
      'aria-describedby': 'email-hint email-error',
      id: 'email',
      name: 'email',
      required: true
    })
    expect(html).toMatch(/<label[^>]*for="email"[^>]*>Email<span aria-hidden="true" class="ui-field__required">/u)
    expect(html).toMatch(/<p[^>]*id="email-hint"[^>]*>We only use it to sign you in\.<\/p>/u)
    expect(html).toMatch(/<p[^>]*id="email-error"/u)
    expect(html.indexOf('<label')).toBeLessThan(html.indexOf('<input'))
    expect(html.indexOf('<input')).toBeLessThan(html.indexOf('id="email-hint"'))
    expect(html.indexOf('id="email-hint"')).toBeLessThan(html.indexOf('id="email-error"'))
  })

  it('shows its own error from the form errors', async () => {
    const { control, html } = await renderField({
      errors: { email: 'That email is taken.', name: 'Enter a name.' },
      label: 'Email',
      name: 'email'
    })

    expect(control?.['aria-invalid']).toBe('true')
    expect(html).toContain('data-invalid="true"')
    expect(html).toContain('That email is taken.')
    expect(html).not.toContain('Enter a name.')
  })

  it('keeps its share of a FieldGroup row', async () => {
    const { html } = await renderField({ label: 'Expiry', name: 'expiry', span: 'half' })

    expect(html).toContain('data-ui-field-span="half"')
  })

  it('gives fields without an ID their own', async () => {
    const [first, second] = await Promise.all([renderField({ label: 'One' }), renderField({ label: 'Two' })])

    expect(first.control?.id).toBeTruthy()
    expect(first.control?.id).not.toBe(second.control?.id)
  })

  it('keeps every node of a markup child', async () => {
    const html = await container.renderToString(MarkupChild, { props: { controlId: 'handle', label: 'Handle' } })

    expect(html).toContain('<span class="before">@</span>')
    expect(html).toContain('id="handle"')
    expect(html).toMatch(/<label[^>]*for="handle"/u)
  })
})

describe('Field without a label', () => {
  it('renders only its children', async () => {
    const html = await container.renderToString(MarkupChild, { props: { controlId: 'handle' } })

    expect(html).toContain('<span class="before">@</span>')
    expect(html).toContain('data-ui-field-control="handle"')
    expect(html).not.toContain('<label')
    expect(html).not.toContain('data-ui-field-error')
  })
})

describe('Form with messages', () => {
  it('gives every control its text through the form', async () => {
    const html = await container.renderToString(Form, {
      props: { 'data-error-min': 'Own limit', messages: { min: 'From {min}', required: 'Fill this in.' } }
    })

    expect(html).toContain('data-error-required="Fill this in."')
    expect(html).toContain('data-error-min="Own limit"')
    expect(html).not.toContain('messages=')
  })
})
