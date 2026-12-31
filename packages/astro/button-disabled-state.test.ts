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

// Astro's own compiler and runtime, resolved through the installed `astro` package.
const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))

let directory: string
let Button: AstroComponent
let container: AstroContainer

/** The rendered `<button>` start tag, which carries every styling hook. */
const startTag = async (props: Record<string, unknown>): Promise<string> => {
  const html = await container.renderToString(Button, { props, slots: { default: 'Save' } })

  return html.slice(0, html.indexOf('>') + 1)
}

/** What a script setting `button.disabled = false` does to the markup. */
const withoutDisabled = (tag: string): string => tag.replace(/ disabled(?:="")?(?=[ >])/u, '')

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  const filename = new URL('./components/Button.astro', import.meta.url).pathname
  const source = await readFile(filename, 'utf8')
  const { code } = compiler.transform(source, {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })

  directory = await mkdtemp(join(tmpdir(), 'lumen-button-'))

  const output = join(directory, 'button.ts')

  // Stylesheets don't affect markup and their relative paths don't resolve from the temporary file.
  await writeFile(output, code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

  const compiled: unknown = await import(pathToFileURL(output).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error('Expected Button to compile to an Astro component.')

  Button = component

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('Button disabled state', () => {
  it('marks a disabled native button with the attribute only', async () => {
    const tag = await startTag({ disabled: true })

    expect(tag).toMatch(/ disabled(?:="")?[ >]/u)
    expect(tag).not.toContain('ui-button--disabled')
  })

  it('drops every disabled hook when a script enables a button rendered disabled', async () => {
    for (const variant of [
      'default',
      'secondary',
      'outline',
      'ghost',
      'link',
      'destructive',
      'soft',
      'dashed',
      'raised',
      'wave',
      'iris',
      'orbit',
      'shine',
      'launch'
    ]) {
      const disabled = await startTag({ disabled: true, variant })

      expect(withoutDisabled(disabled)).toBe(await startTag({ variant }))
    }
  })

  it('needs only the attribute when a script disables a button rendered enabled', async () => {
    const enabled = await startTag({ size: 'sm', tone: 'danger' })

    expect(enabled).not.toMatch(/ disabled(?:="")?[ >]/u)
    expect(enabled).not.toContain('ui-button--disabled')
    expect(enabled).toBe(withoutDisabled(await startTag({ disabled: true, size: 'sm', tone: 'danger' })))
  })

  it('keeps a loading button focusable with aria-disabled instead of the native attribute', async () => {
    const tag = await startTag({ loading: true })

    expect(tag).toContain('aria-busy="true"')
    expect(tag).toContain('aria-disabled="true"')
    expect(tag).toContain('ui-button--loading')
    expect(tag).not.toMatch(/ disabled(?:="")?[ >]/u)
    expect(tag).not.toContain('ui-button--disabled')
  })

  it('renders the loading spinner before the label', async () => {
    const html = await container.renderToString(Button, { props: { loading: true }, slots: { default: 'Save' } })

    expect(html).toMatch(
      /<span aria-hidden="true" class="ui-spinner"><\/span>\s*<span class="ui-button__content">Save/u
    )
  })

  it('keeps an explicit disabled native alongside loading', async () => {
    const tag = await startTag({ disabled: true, loading: true })

    expect(tag).toMatch(/ disabled(?:="")?[ >]/u)
    expect(tag).toContain('aria-busy="true"')
    expect(tag).toContain('aria-disabled="true"')
  })

  it('keeps the default variant and radius when variant and shape are omitted', async () => {
    const tag = await startTag({})

    expect(tag).toContain('class="ui-button ui-button--default ui-button--default-size"')
    expect(tag).not.toContain('ui-button--pill')
  })

  it.each(['soft', 'dashed', 'raised', 'wave', 'iris', 'orbit', 'shine', 'launch'])(
    'maps the %s variant to its class',
    async variant => {
      const tag = await startTag({ variant })

      expect(tag).toContain(`ui-button--${variant}`)
      expect(tag).not.toContain('ui-button--default ')
    }
  )

  it('adds the pill shape after the size without leaking the prop', async () => {
    const tag = await startTag({ shape: 'pill', size: 'sm', variant: 'raised' })

    expect(tag).toContain('class="ui-button ui-button--raised ui-button--sm ui-button--pill"')
    expect(tag).not.toContain(' shape=')
  })

  it('drops every loading hook when the button is not loading', async () => {
    const tag = await startTag({ loading: false })

    expect(tag).not.toContain('aria-busy')
    expect(tag).not.toContain('aria-disabled')
    expect(tag).not.toContain('ui-button--loading')
  })
})

describe('Button effects', () => {
  const effects = ['orbit', 'shine', 'launch'] as const

  it('adds no effect class or attribute by default or when every flag is false', async () => {
    for (const props of [{}, { launch: false, orbit: false, shine: false }]) {
      const tag = await startTag(props)

      expect(tag).toContain('class="ui-button ui-button--default ui-button--default-size"')
      expect(tag).not.toContain('ui-button--effect-')

      for (const effect of effects) expect(tag).not.toContain(` ${effect}`)
    }
  })

  it.each(effects)('maps %s to its effect class without leaking the prop', async effect => {
    const tag = await startTag({ [effect]: true })

    expect(tag).toContain(`class="ui-button ui-button--default ui-button--default-size ui-button--effect-${effect}"`)
    expect(tag).not.toContain(` ${effect}=`)
  })

  it('combines every effect with a variant, size, shape, tone and liquid', async () => {
    const tag = await startTag({
      launch: true,
      liquid: true,
      orbit: true,
      shape: 'pill',
      shine: true,
      size: 'sm',
      tone: 'success',
      variant: 'outline'
    })

    expect(tag).toContain(
      'class="ui-button ui-button--tone-success ui-button--outline ui-button--sm ui-button--pill ui-button--effect-orbit ui-button--effect-shine ui-button--effect-launch"'
    )
    expect(tag).toContain('data-ui-liquid="true"')
  })

  it('keeps a matching variant independent of its effect', async () => {
    const tag = await startTag({ variant: 'shine' })

    expect(tag).toContain('ui-button--shine')
    expect(tag).not.toContain('ui-button--effect-')
  })
})
