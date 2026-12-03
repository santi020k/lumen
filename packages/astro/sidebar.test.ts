import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { lumenSidebarCollapseQuery } from '@santi020k/lumen-core'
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
let Sidebar: AstroComponent
let SidebarTrigger: AstroComponent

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
      .replaceAll(/\bfrom\s+(['"])\.\/Button\.astro\1/gu, "from './button.ts'")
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

  directory = await mkdtemp(join(tmpdir(), 'lumen-sidebar-'))

  await compile(compiler, 'Button', 'button.ts')

  Sidebar = await compile(compiler, 'Sidebar', 'sidebar.ts')

  SidebarTrigger = await compile(compiler, 'SidebarTrigger', 'sidebar-trigger.ts')

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('Sidebar collapse', () => {
  it('keeps the default sidebar out of the popover contract', async () => {
    const tag = startTag(await container.renderToString(Sidebar, { props: { 'aria-label': 'App' } }), 'aside')

    expect(tag).toContain('class="ui-sidebar"')
    expect(tag).not.toContain('popover')
    expect(tag).not.toContain('data-collapse')
    expect(tag).not.toContain('data-ui-sidebar')
  })

  it('renders a sheet sidebar as an auto popover with a runtime hook', async () => {
    const tag = startTag(
      await container.renderToString(Sidebar, {
        props: { 'aria-label': 'App', collapse: 'sheet', glass: 'subtle', id: 'app-nav' }
      }),
      'aside'
    )

    expect(tag).toMatch(/class="ui-sidebar ui-sidebar--sheet ui-sidebar--glass/u)
    expect(tag).toContain('popover="auto"')
    expect(tag).toContain('data-collapse="sheet"')
    expect(tag).toMatch(/ data-ui-sidebar(?:="")?[ >]/u)
    expect(tag).toContain('id="app-nav"')
  })
})

describe('SidebarTrigger', () => {
  it('composes a ghost icon Button that toggles its sidebar', async () => {
    const html = await container.renderToString(SidebarTrigger, { props: { target: 'app-nav' } })
    const tag = startTag(html, 'button')

    expect(tag).toMatch(/class="ui-button ui-button--ghost ui-button--icon ui-sidebar-trigger"/u)
    expect(tag).toContain('data-slot="sidebar-trigger"')
    expect(tag).not.toContain('data-slot="button"')
    expect(tag).toContain('data-action="toggle"')
    expect(tag).toContain('popovertarget="app-nav"')
    expect(tag).toContain('popovertargetaction="toggle"')
    expect(tag).toContain('aria-controls="app-nav"')
    expect(tag).toContain('type="button"')
    expect(html).toContain('<span aria-hidden="true" class="ui-sidebar-trigger__icon"></span>')
    expect(html).toContain('<span class="ui-sr-only">Menu</span>')
  })

  it('hides the sheet from inside with a close action and custom name', async () => {
    const closing = await container.renderToString(SidebarTrigger, { props: { action: 'close', target: 'app-nav' } })

    expect(startTag(closing, 'button')).toContain('popovertargetaction="hide"')
    expect(closing).toContain('data-action="close"')
    expect(closing).toContain('<span class="ui-sr-only">Close menu</span>')

    const named = await container.renderToString(SidebarTrigger, {
      props: { label: 'Hide navigation', target: 'app-nav' }
    })

    expect(named).toContain('<span class="ui-sr-only">Hide navigation</span>')
  })

  it('lets content replace the icon and its hidden name', async () => {
    const html = await container.renderToString(SidebarTrigger, {
      props: { label: 'Ignored', target: 'app-nav' },
      slots: { default: 'Browse' }
    })

    expect(startTag(html, 'button')).toContain('ui-button--default-size')
    expect(html).toContain('Browse')
    expect(html).not.toContain('ui-sidebar-trigger__icon')
    expect(html).not.toContain('Ignored')
  })
})

describe('Sidebar stylesheet', () => {
  it('keeps the collapse query in step with the generated stylesheet', async () => {
    const css = await readFile(new URL('../core/styles/parts/sidebar.css', import.meta.url), 'utf8')
    const trigger = await readFile(new URL('../core/styles/parts/sidebar-trigger.css', import.meta.url), 'utf8')

    expect(lumenSidebarCollapseQuery).toBe('(width < 48rem)')
    expect(css).toContain('@media (width < 48rem)')
    expect(css).toContain('.ui-sidebar--sheet:not(:popover-open)')
    expect(trigger).toContain('@media (width >= 48rem)')
    expect(trigger).toContain('@supports not selector(:popover-open)')
  })
})
