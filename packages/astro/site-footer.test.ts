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

let directory: string
let container: AstroContainer
let SiteFooter: AstroComponent
let SiteFooterGroup: AstroComponent

/** Compiles a component into the temporary directory; stylesheets don't affect markup. */
const compile = async (compiler: CompilerModule, name: string, output: string): Promise<AstroComponent> => {
  const filename = new URL(`./components/${name}.astro`, import.meta.url).pathname
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const path = join(directory, output)

  await writeFile(path, code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

  const compiled: unknown = await import(pathToFileURL(path).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

/** The markup from the first element that carries `marker` to the end of the document. */
const fromMarker = (html: string, marker: string): string => {
  const index = html.indexOf(marker)

  if (index === -1) return ''

  return html.slice(html.lastIndexOf('<', index))
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-site-footer-'))

  SiteFooter = await compile(compiler, 'SiteFooter', 'site-footer.ts')
  SiteFooterGroup = await compile(compiler, 'SiteFooterGroup', 'site-footer-group.ts')

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('SiteFooter colophon', () => {
  it('opens the bottom row with the colophon, before the legal links', async () => {
    const html = await container.renderToString(SiteFooter, {
      slots: { colophon: '<p>© 2026 Acme</p>', legal: '<a href="/privacy">Privacy</a>' }
    })
    const legal = fromMarker(html, 'data-slot="site-footer-legal"')

    expect(legal).toMatch(
      /^<div class="ui-site-footer__legal" data-slot="site-footer-legal">\s*<div class="ui-site-footer__colophon" data-slot="site-footer-colophon">\s*<p>© 2026 Acme<\/p>\s*<\/div>\s*<a href="\/privacy">Privacy<\/a>\s*<\/div>/u
    )
  })

  it('renders the bottom row for a colophon alone, and no colophon part without one', async () => {
    const colophonOnly = await container.renderToString(SiteFooter, { slots: { colophon: '<p>© 2026 Acme</p>' } })
    const legalOnly = await container.renderToString(SiteFooter, { slots: { legal: '<p>© 2026 Acme</p>' } })
    const empty = await container.renderToString(SiteFooter, { slots: { default: '<p>Links</p>' } })

    expect(colophonOnly).toContain('data-slot="site-footer-legal"')
    expect(colophonOnly).toContain('data-slot="site-footer-colophon"')
    expect(legalOnly).toContain('data-slot="site-footer-legal"')
    expect(legalOnly).not.toContain('site-footer-colophon')
    expect(empty).not.toContain('site-footer-legal')
  })
})

describe('SiteFooterGroup', () => {
  it('renders a titled list from links and leaves out unsafe or unlabeled ones', async () => {
    const html = await container.renderToString(SiteFooterGroup, {
      props: {
        class: 'extra',
        links: [
          { href: '/docs', label: ' Docs ' },
          { href: 'https://example.com', label: 'Example' },
          { href: 'javascript:alert(1)', label: 'Unsafe' },
          { href: '/blank', label: '  ' }
        ],
        title: 'Product'
      }
    })

    expect(html).toMatch(
      /^<div class="ui-site-footer__group extra" data-slot="site-footer-group">\s*<h2 class="ui-site-footer__group-title" data-slot="site-footer-group-title">Product<\/h2>\s*<ul class="ui-site-footer__group-list" data-slot="site-footer-group-list">\s*<li><a href="\/docs">Docs<\/a><\/li>\s*<li><a href="https:\/\/example.com\/">Example<\/a><\/li>\s*<\/ul>\s*<\/div>$/u
    )
    expect(html).not.toContain('Unsafe')
  })

  it('lists slotted items and clamps the heading level', async () => {
    const html = await container.renderToString(SiteFooterGroup, {
      props: { headingLevel: 9, title: 'Company' },
      slots: { default: '<li><a href="/about">About</a></li>' }
    })

    expect(html).toContain('<h6 class="ui-site-footer__group-title" data-slot="site-footer-group-title">Company</h6>')
    expect(html).toMatch(
      /<ul class="ui-site-footer__group-list" data-slot="site-footer-group-list">\s*<li><a href="\/about">About<\/a><\/li>\s*<\/ul>/u
    )
  })

  it('uses a third-level heading when asked', async () => {
    const html = await container.renderToString(SiteFooterGroup, { props: { headingLevel: 3, title: 'Resources' } })

    expect(html).toContain('<h3 class="ui-site-footer__group-title" data-slot="site-footer-group-title">Resources</h3>')
  })
})
