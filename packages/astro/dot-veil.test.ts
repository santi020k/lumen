// @vitest-environment jsdom
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { runtimeController as dotVeil } from './runtime/controllers/dot-veil.js'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
// Vite rewrites a literal `new URL('./…')` to an asset address in a jsdom suite, so join paths instead.
const packageDirectory = dirname(fileURLToPath(import.meta.url))

let container: AstroContainer
let directory: string
let DotVeil: AstroComponent

/** Compiles a component next to its compiled siblings; stylesheets don't affect markup. */
const compile = async (compiler: CompilerModule, name: string): Promise<AstroComponent> => {
  const filename = join(packageDirectory, 'components', `${name}.astro`)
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
      .replaceAll(/\bfrom\s+(['"])\.\/Button\.astro\1/gu, "from './Button.ts'")
  )

  const compiled: unknown = await import(path)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

const part = (selector: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(selector)

  if (!element) throw new Error(`Expected ${selector}`)

  return element
}

const render = async (props: Record<string, unknown> = {}): Promise<HTMLElement> => {
  document.body.innerHTML = await container.renderToString(DotVeil, {
    props: { label: 'the ending', ...props },
    slots: { default: 'The gardener moved the clocks.' }
  })

  return part('.ui-dot-veil')
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  // A jsdom suite only imports modules from inside the repository, which ignores `.tmp-*`.
  directory = await mkdtemp(join(packageDirectory, '.tmp-dot-veil-'))

  await compile(compiler, 'Button')

  DotVeil = await compile(compiler, 'DotVeil')

  container = await AstroContainer.create()
}, 60_000)

afterEach(() => {
  dotVeil.cleanup()

  document.body.replaceChildren()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('DotVeil', () => {
  it('renders a closed veil and the button that controls it', async () => {
    const veil = await render()
    const button = part('button')
    const content = part('.ui-dot-veil__frame > .ui-dot-veil__content')

    expect(veil.dataset.state).toBe('closed')
    expect(veil.dataset.tone).toBe('neutral')
    expect(content.textContent).toBe('The gardener moved the clocks.')
    expect(button.classList.contains('ui-dot-veil__toggle')).toBe(true)
    expect(button.getAttribute('type')).toBe('button')
    expect(button.getAttribute('aria-controls')).toBe(content.id)
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(button.textContent.trim()).toBe('Show the ending')
  })

  it('takes its own id, copy, tone and starting state', async () => {
    const veil = await render({ id: 'plot', labels: { hide: 'Cover {label}' }, open: true, tone: 'accent' })

    expect(veil.id).toBe('plot')
    expect(veil.dataset.state).toBe('open')
    expect(veil.dataset.tone).toBe('accent')
    expect(part('.ui-dot-veil__content').id).toBe('plot-content')
    expect(part('button').getAttribute('aria-expanded')).toBe('true')
    expect(part('button').textContent.trim()).toBe('Cover the ending')
  })

  it('opens and closes the rendered markup from the runtime', async () => {
    const veil = await render()
    const button = part('button')

    dotVeil.init(document)

    button.click()

    expect(veil.dataset.state).toBe('open')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(button.textContent.trim()).toBe('Hide the ending')

    button.click()

    expect(veil.dataset.state).toBe('closed')
    expect(button.textContent.trim()).toBe('Show the ending')
  })
})
