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
let FormattedNumber: AstroComponent
let container: AstroContainer

/** The rendered element's text, which must be the formatted number with nothing around it. */
const textOf = (html: string): string => html.replaceAll(/<[^>]*>/gu, '')

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  const filename = new URL('./components/FormattedNumber.astro', import.meta.url).pathname
  const source = await readFile(filename, 'utf8')

  // Compile without HTML compression so authored whitespace between the expressions would survive.
  const { code } = compiler.transform(source, {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })

  directory = await mkdtemp(join(tmpdir(), 'lumen-formatted-number-'))

  const output = join(directory, 'formatted-number.ts')

  // Stylesheets don't affect markup and their relative paths don't resolve from the temporary file.
  await writeFile(output, code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

  const compiled: unknown = await import(pathToFileURL(output).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error('Expected FormattedNumber to compile to an Astro component.')

  FormattedNumber = component

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('FormattedNumber rendering', () => {
  it('renders the number text with no whitespace around it', async () => {
    const html = await container.renderToString(FormattedNumber, { props: { value: 1234.5 } })

    expect(html).toBe('<data data-slot="formatted-number" value="1234.5" class="ui-formatted-number">1,234.5</data>')
  })

  it('keeps the visible and accessible currency text free of surrounding whitespace', async () => {
    const html = await container.renderToString(FormattedNumber, {
      props: { currency: 'USD', format: 'currency', value: 9.99 }
    })

    expect(html).toContain('<span aria-hidden="true" data-slot="formatted-number-text">$9.99</span>')
    expect(html).toContain('<span class="ui-sr-only">9.99 US dollars</span>')
    expect(textOf(html)).toBe('$9.999.99 US dollars')
    expect(html).not.toMatch(/>\s|\s</u)
  })

  it('renders the fallback in a span without surrounding whitespace', async () => {
    const html = await container.renderToString(FormattedNumber, { props: { value: 'not a number' } })

    expect(html).toMatch(/^<span\b/u)
    expect(textOf(html)).toBe(textOf(html).trim())
    expect(html).toContain('data-invalid')
  })
})
