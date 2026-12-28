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
// Field imports FieldError and Label, so those two compile first.
const names = [
  'FieldError',
  'Label',
  'Field',
  'Input',
  'Select',
  'Textarea',
  'Grid',
  'TextField',
  'SelectField',
  'TextareaField',
  'FieldRow',
  'ChoiceList',
  'FieldGroup',
  'Form',
  'FormActions',
  'FormSection',
  'RadioCard'
] as const

let directory: string
let container: AstroContainer
const components = new Map<string, AstroComponent>()

/** Compiles a component next to its compiled siblings; stylesheets don't affect markup. */
const compile = async (compiler: CompilerModule, name: string): Promise<AstroComponent> => {
  const folder = ['TextField', 'SelectField', 'TextareaField', 'FieldRow'].includes(name) ? 'internal' : 'components'
  const filename = new URL(`./${folder}/${name}.astro`, import.meta.url).pathname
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
      .replaceAll('../components/', './')
      .replaceAll('./field-options', new URL('./internal/field-options.ts', import.meta.url).href)
      .replaceAll(/\bfrom\s+(['"])\.\/([A-Za-z]+)\.astro\1/gu, "from './$2.ts'")
      .replaceAll('../internal/render-id', new URL('./internal/render-id.ts', import.meta.url).href)
  )

  const compiled: unknown = await import(pathToFileURL(path).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

const render = async (
  name: (typeof names)[number],
  props: Record<string, unknown> = {},
  slots: Record<string, string> = {}
): Promise<string> => {
  const component = components.get(name)

  if (!component) throw new Error(`Expected ${name} to be compiled.`)

  return container.renderToString(component, { props, slots })
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-form-layout-'))

  for (const name of names) components.set(name, await compile(compiler, name))

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('form looks', () => {
  it('writes the look and label placement on the form only when they are set', async () => {
    const styled = await render('Form', { fieldVariant: 'filled', labelPlacement: 'start' })
    const plain = await render('Form')

    expect(styled).toContain('data-ui-field-variant="filled"')
    expect(styled).toContain('data-ui-label-placement="start"')
    expect(plain).not.toContain('data-ui-field-variant')
    expect(plain).not.toContain('data-ui-label-placement')
  })

  it('keeps preset and density on the form alongside explicit field overrides', async () => {
    const html = await render('Form', { density: 'compact', preset: 'minimal', fieldVariant: 'filled' })

    expect(html).toContain('data-ui-density="compact"')
    expect(html).toContain('data-ui-form-preset="minimal"')
    expect(html).toContain('data-ui-field-variant="filled"')
  })

  it('wires the three shortcuts through Field and passes native attributes to their controls', async () => {
    for (const name of ['TextField', 'SelectField', 'TextareaField'] as const) {
      const html = await render(name, {
        'aria-describedby': 'extra',
        error: 'Try again',
        hint: 'Your city',
        id: 'city',
        label: 'City',
        name: 'location',
        required: true,
        span: 'half'
      })

      expect(html).toContain('for="city"')
      expect(html).toContain('name="location"')
      expect(html).toContain('aria-describedby="extra city-hint city-error"')
      expect(html).toContain('aria-invalid="true"')
      expect(html).toContain('data-ui-field-span="half"')
      expect(html).toContain('Try again')
    }

    expect(await render('FieldRow')).toContain('data-ui-field-row="2"')
    expect(await render('FieldRow', { columns: 3 })).toContain('data-ui-field-row="3"')
  })

  it('marks partial spans on a field', async () => {
    expect(await render('Field', { span: 'third' })).toContain('data-ui-field-span="third"')
    expect(await render('Field')).not.toContain('data-ui-field-span')
  })

  it.each(['tile', 'chip'])('keeps the native radio in the %s card', async variant => {
    const html = await render('RadioCard', { label: 'Team', name: 'plan', value: 'team', variant })

    expect(html).toContain(`ui-selection-card--${variant}`)
    expect(html).toContain('type="radio"')
  })
})

describe('form layout components', () => {
  it.each([
    ['FieldGroup', 'field-group', 'fields'],
    ['ChoiceList', 'choice-list', 'items']
  ] as const)('%s names its fieldset with a legend', async (name, slot, part) => {
    const named = await render(name, { legend: 'Card details' }, { default: '<span>content</span>' })
    const unnamed = await render(name, { 'aria-label': 'Card details' })

    expect(named).toContain(`data-slot="${slot}-legend"`)
    expect(named).toContain('Card details')
    expect(named).toContain(`<div data-slot="${slot}-${part}"><span>content</span></div>`)
    expect(unnamed).not.toContain('<legend')
    expect(unnamed).toContain('aria-label="Card details"')
  })

  it('FormSection labels its region with its heading', async () => {
    const html = await render('FormSection', { description: 'Shown on your page.', headingLevel: 3, title: 'Profile' })
    const id = /aria-labelledby="([^"]+)"/u.exec(html)?.[1]

    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`<h3[^>]*id="${id}"`, 'u'))
    expect(html).toContain('Shown on your page.')
  })

  it('FormActions announces its status and renders none by default', async () => {
    expect(await render('FormActions', { status: 'Unsaved changes', sticky: true })).toMatch(
      /ui-form-actions--sticky[\s\S]*role="status"[\s\S]*Unsaved changes/u
    )
    expect(await render('FormActions')).not.toContain('role="status"')
  })
})
