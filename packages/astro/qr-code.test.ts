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
let QRCode: AstroComponent
let container: AstroContainer

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  const filename = new URL('./components/QRCode.astro', import.meta.url).pathname
  const source = await readFile(filename, 'utf8')

  const { code } = compiler.transform(source, {
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })

  directory = await mkdtemp(join(tmpdir(), 'lumen-qr-code-'))

  const output = join(directory, 'qr-code.ts')

  // Stylesheets don't affect markup and their relative paths don't resolve from the temporary file.
  await writeFile(output, code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

  const compiled: unknown = await import(pathToFileURL(output).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error('Expected QRCode to compile to an Astro component.')

  QRCode = component

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('QRCode rendering', () => {
  it('names the code and shows its value', async () => {
    const html = await container.renderToString(QRCode, { props: { size: 120, value: 'https://example.com' } })

    expect(html).toContain('--ui-qr-code-size:120px')
    expect(html).toContain('alt="QR code for https://example.com"')
    expect(html).toContain('>https://example.com</figcaption>')
    expect(html).not.toContain('ui-qr-code__logo')
  })

  it('keeps a private value out of the text when it has a label and caption', async () => {
    const html = await container.renderToString(QRCode, {
      props: { caption: 'Guest Wi-Fi', label: 'Join the guest Wi-Fi', value: 'WIFI:T:WPA;S:Guest;P:secret-pass;;' }
    })

    expect(html).toContain('alt="Join the guest Wi-Fi"')
    expect(html).toContain('>Guest Wi-Fi</figcaption>')
    expect(html).not.toContain('secret-pass')
  })

  it('draws the logo over the code and colors the frame', async () => {
    const html = await container.renderToString(QRCode, {
      props: { background: '#faf5ff', logo: '/logo.svg', showValue: false, value: 'https://example.com' }
    })

    expect(html).toMatch(/<img[^>]*class="ui-qr-code__logo"[^>]*src="\/logo\.svg"/u)
    expect(html).toContain('--ui-qr-code-background:#faf5ff')
    expect(html).not.toContain('figcaption')
  })

  it('explains a value that does not fit, or shows the slot', async () => {
    const props = { showValue: false, value: 'a'.repeat(5000) }

    expect(await container.renderToString(QRCode, { props })).toContain('>Unable to generate QR code</span>')

    const html = await container.renderToString(QRCode, { props, slots: { default: 'Use the link instead' } })

    expect(html).toContain('Use the link instead')
    expect(html).not.toContain('Unable to generate QR code')
  })
})
