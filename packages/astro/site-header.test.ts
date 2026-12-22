import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, beforeAll, describe, expect, test as it, test } from 'vitest'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
const renderIdModule = new URL('./internal/render-id.ts', import.meta.url).href

let directory: string
let container: AstroContainer
let SiteHeader: AstroComponent

/** The opening tag of the first element that carries `marker`. */
const tagWith = (html: string, marker: string): string => {
  const index = html.indexOf(marker)

  if (index === -1) return ''

  const start = html.lastIndexOf('<', index)

  return html.slice(start, html.indexOf('>', index) + 1)
}

const render = (props: Record<string, unknown> = {}): Promise<string> =>
  container.renderToString(SiteHeader, {
    props: { id: 'site', ...props },
    slots: {
      actions: '<button type="button">Theme</button>',
      brand: '<a href="/">Acme</a>',
      default: '<a href="/docs">Docs</a>'
    }
  })

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-site-header-'))

  const filename = new URL('./components/SiteHeader.astro', import.meta.url).pathname
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const output = join(directory, 'site-header.ts')

  // Stylesheets don't affect markup; the relative render-id import must still resolve from the temp file.
  await writeFile(
    output,
    code
      .replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, '')
      .replaceAll(/\bfrom\s+(['"])\.\.\/internal\/render-id\1/gu, `from '${renderIdModule}'`)
  )

  const compiled: unknown = await import(pathToFileURL(output).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error('Expected SiteHeader to compile to an Astro component.')

  SiteHeader = component

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('SiteHeader collapse', () => {
  it('keeps the default panel markup: a hidden disclosure toggle and an inline panel', async () => {
    const html = await render()
    const root = tagWith(html, 'data-slot="site-header"')
    const toggle = tagWith(html, 'data-ui-site-header-toggle')
    const panel = tagWith(html, 'data-slot="site-header-panel"')

    expect(root).toMatch(/class="ui-site-header ui-site-header--sticky"/u)
    expect(root).not.toContain('data-collapse')
    expect(toggle).toContain('aria-controls="site-panel"')
    expect(toggle).toContain('aria-expanded="false"')
    expect(toggle).toMatch(/ hidden[ >]/u)
    expect(toggle).not.toContain('popovertarget')
    expect(panel).toContain('id="site-panel"')
    expect(panel).not.toContain('popover')
    expect(html).not.toContain('site-header-close')
  })

  it('renders the sheet as a native popover the toggle opens without script', async () => {
    const html = await render({ collapse: 'sheet' })
    const root = tagWith(html, 'data-slot="site-header"')
    const toggle = tagWith(html, 'data-ui-site-header-toggle')
    const panel = tagWith(html, 'data-slot="site-header-panel"')
    const close = tagWith(html, 'data-slot="site-header-close"')

    expect(root).toMatch(/class="ui-site-header ui-site-header--sticky ui-site-header--sheet"/u)
    expect(root).toContain('data-collapse="sheet"')
    expect(root).toMatch(/ data-ui-site-header(?:="")?[ >]/u)
    expect(toggle).toContain('aria-controls="site-panel"')
    expect(toggle).toContain('popovertarget="site-panel"')
    expect(toggle).not.toContain('aria-expanded')
    expect(toggle).not.toMatch(/ hidden[ >=]/u)
    expect(panel).toContain('popover="auto"')
    expect(close).toContain('type="button"')
    expect(close).toContain('popovertarget="site-panel"')
    expect(close).toContain('popovertargetaction="hide"')
    expect(html).toContain('<span class="ui-site-header__toggle-label">Close menu</span>')
    // The close button leads the sheet, before the navigation and the actions.
    expect(html.indexOf('site-header-close')).toBeLessThan(html.indexOf('data-slot="site-header-nav"'))
    expect(html.indexOf('data-slot="site-header-nav"')).toBeLessThan(html.indexOf('data-slot="site-header-actions"'))
  })

  it('names the close button and falls back from a blank label', async () => {
    const named = await render({ closeLabel: 'Hide navigation', collapse: 'sheet' })

    expect(named).toContain('<span class="ui-site-header__toggle-label">Hide navigation</span>')

    const blank = await render({ closeLabel: '   ', collapse: 'sheet' })

    expect(blank).toContain('<span class="ui-site-header__toggle-label">Close menu</span>')
  })

  it('treats an unknown collapse value as the default panel', async () => {
    const html = await render({ collapse: 'drawer' })

    expect(tagWith(html, 'data-slot="site-header"')).not.toContain('data-collapse')
    expect(tagWith(html, 'data-slot="site-header-panel"')).not.toContain('popover')
    expect(html).not.toContain('site-header-close')
  })
})

describe('SiteHeader sheet stylesheet', () => {
  it('keeps the sheet below the same 40rem container width as the panel', async () => {
    const css = await readFile(new URL('../core/styles/parts/site-header.css', import.meta.url), 'utf8')

    expect(css).toContain('.ui-site-header--sheet .ui-site-header__panel:not(:popover-open)')
    expect(css).toContain('.ui-site-header--sheet .ui-site-header__panel::backdrop')
    expect(css).toContain('@supports not selector(:popover-open)')
    expect(css).toMatch(/@supports selector\(:popover-open\)\s*\{\s*@container ui-site-header \(width < 40rem\)/u)
    expect(css).toContain('--ui-site-header-sheet-width')
  })
})

test('renders safe submenu links, matches paths and accepts separate collapsed content', async () => {
  const html = await container.renderToString(SiteHeader, {
    props: {
      currentPath: '/docs/',
      items: [
        {
          label: 'Learn',
          children: [
            { href: '/docs?tab=web', label: 'Guide' },
            { href: 'javascript:bad', label: 'Bad' }
          ]
        }
      ]
    },
    slots: { collapsed: '<a href="/all">All pages</a>' }
  })

  expect(html).toContain('<summary>Learn</summary>')
  expect(tagWith(html, 'href="/docs?tab=web"')).toContain('aria-current="page"')
  expect(html).not.toContain('javascript:')
  expect(html).toContain('data-has-collapsed')
  expect(html).toContain('data-slot="site-header-collapsed"')
})
