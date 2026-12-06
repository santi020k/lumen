import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, beforeAll, expect, test } from 'vitest'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

interface JsdomModule {
  JSDOM: new (html: string) => { window: { document: Document } }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isJsdomModule = (value: unknown): value is JsdomModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'JSDOM') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
const jsdom: unknown = createRequire(import.meta.url)('jsdom')
if (!isJsdomModule(jsdom)) throw new Error('Expected jsdom to export JSDOM.')

const components = new Map<string, AstroComponent>()
let directory: string | undefined
let container: AstroContainer

const resolveImport = (specifier: string, filename: string): string => {
  if (specifier.startsWith('file:') || specifier.startsWith('node:') || specifier.endsWith('.css')) return specifier
  if (!specifier.startsWith('.') && !specifier.startsWith('/')) return import.meta.resolve(specifier)

  const dependency = resolve(dirname(filename), specifier)
  let source = dependency

  if (!extname(dependency)) source = `${dependency}.ts`
  else if (dependency.endsWith('.js') && !existsSync(dependency)) source = `${dependency.slice(0, -3)}.ts`

  return pathToFileURL(source).href
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)
  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-starter-markup-'))

  for (const name of ['Button', 'VisuallyHidden', 'SplitText', 'Toast', 'ToastViewport', 'ScrollProgress']) {
    const filename = new URL(`./components/${name}.astro`, import.meta.url).pathname
    const source = await readFile(filename, 'utf8')
    const { code } = compiler.transform(source, {
      compact: false,
      filename,
      internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
      resolvePath: (specifier: string) => resolveImport(specifier, filename)
    })
    const relocated = code.replaceAll(
      /\b(from\s+)(['"])([^'"\n]+)\2/gu,
      (_match: string, prefix: string, quote: string, specifier: string) =>
        `${prefix}${quote}${resolveImport(specifier, filename)}${quote}`
    )
    const output = join(directory, `${name}.ts`)

    await writeFile(output, relocated.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

    const compiled: unknown = await import(pathToFileURL(output).href)
    const component: unknown =
      typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

    if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)
    components.set(name, component)
  }

  container = await AstroContainer.create()
})

afterAll(async () => {
  if (directory) await rm(directory, { force: true, recursive: true })
})

const render = async (name: string, props: Record<string, unknown> = {}, content = ''): Promise<string> => {
  const component = components.get(name)
  if (!component) throw new Error(`Missing compiled ${name}`)

  return container.renderToString(component, { props, slots: { default: content } })
}

test('SplitText contains its text once while generated visual fragments retain words and whitespace', async () => {
  const value = 'Ship  calm & clear'
  const document = new jsdom.JSDOM(await render('SplitText', { as: 'h2', by: 'char', text: value })).window.document
  const heading = document.querySelector('h2')

  expect(heading?.textContent?.trim()).toBe(value)
  expect(heading?.querySelector('.ui-split-text__visual')?.getAttribute('aria-hidden')).toBe('true')
  expect(
    [...document.querySelectorAll<HTMLElement>('[data-ui-split-value]')].map(part => part.dataset.uiSplitValue).join('')
  ).toBe(value)
})

test('VisuallyHidden preserves punctuation immediately after a visible button label', async () => {
  const hidden = await render('VisuallyHidden', {}, ', Lamp')
  const document = new jsdom.JSDOM(await render('Button', {}, `Add to bag${hidden}`)).window.document

  expect(document.querySelector('.ui-button__content')?.textContent).toBe('Add to bag, Lamp')
})

test('Toast announces destructive results as an assertive alert and others as a polite status', async () => {
  const announcement = async (props: Record<string, unknown>) => {
    const toast = new jsdom.JSDOM(await render('Toast', props, 'Saved')).window.document.querySelector('aside')

    return { live: toast?.getAttribute('aria-live'), role: toast?.getAttribute('role') }
  }

  expect(await announcement({})).toEqual({ live: 'polite', role: 'status' })
  expect(await announcement({ variant: 'success' })).toEqual({ live: 'polite', role: 'status' })
  expect(await announcement({ variant: 'destructive' })).toEqual({ live: 'assertive', role: 'alert' })
  expect(await announcement({ announce: 'assertive' })).toEqual({ live: 'assertive', role: 'alert' })
})

test('silent Toast retains content without implicit live roles and honors explicit ARIA', async () => {
  const document = new jsdom.JSDOM(await render('Toast', { announce: 'off', variant: 'destructive' }, 'Failed')).window
    .document

  expect(document.querySelector('aside')?.getAttribute('aria-live')).toBe('off')
  expect(document.querySelector('aside')?.getAttribute('role')).toBe('group')
  expect(document.querySelector('aside')?.textContent?.trim()).toBe('Failed')

  const explicit = new jsdom.JSDOM(await render('Toast', { announce: 'off', 'aria-live': 'polite', role: 'status' }))
    .window.document
  expect(explicit.querySelector('aside')?.getAttribute('aria-live')).toBe('polite')
  expect(explicit.querySelector('aside')?.getAttribute('role')).toBe('status')
})

test('ToastViewport delegates announcements to its children by default', async () => {
  const document = new jsdom.JSDOM(await render('ToastViewport')).window.document

  expect(document.querySelector('[data-ui-toast-viewport]')?.getAttribute('aria-live')).toBe('off')
})

test('ScrollProgress waits for measured progress before exposing its track', async () => {
  const document = new jsdom.JSDOM(await render('ScrollProgress')).window.document

  expect(document.querySelector('[data-ui-scroll-progress]')?.hasAttribute('data-ui-scroll-progress-pending')).toBe(
    true
  )
})
