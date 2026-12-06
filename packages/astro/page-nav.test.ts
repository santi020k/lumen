import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

describe('PageNav', () => {
  it('is exported and imports only its own stylesheet', async () => {
    const [index, source] = await Promise.all([read('./index.ts'), read('./components/PageNav.astro')])

    expect(index).toContain("export { default as PageNav } from './components/PageNav.astro'")
    expect(source).toContain("import '../styles/components/page-nav.css'")
  })

  it('renders a named nav landmark with directional rel links and no script', async () => {
    const source = await read('./components/PageNav.astro')

    expect(source).toContain('<nav aria-label={label} class:list={classList} data-slot="page-nav"')
    expect(source).toContain("rel: 'prev'")
    expect(source).toContain("rel: 'next'")
    expect(source).toContain('rel={side.rel}')
    expect(source).not.toContain('<script')
    expect(source).not.toContain('data-ui-page-nav')
  })

  it('validates each side so missing or unsafe links are omitted', async () => {
    const source = await read('./components/PageNav.astro')

    expect(source).toContain('link: resolveLumenPageNavLink(previous)')
    expect(source).toContain('link: resolveLumenPageNavLink(next)')
    expect(source).toContain('sides.map(side => side.link && (')
  })

  it('localizes the landmark and direction labels and renders optional position text', async () => {
    const source = await read('./components/PageNav.astro')

    expect(source).toContain('const copy = resolveLumenPageNavLabels(labels)')
    expect(source).toContain('?? copy.label')
    expect(source).toContain(
      '{positionText && <p class="ui-page-nav__position" data-slot="page-nav-position">{positionText}</p>}'
    )
  })

  it('hides the decorative arrows and flips them in right-to-left layouts', async () => {
    const [source, css] = await Promise.all([
      read('./components/PageNav.astro'),
      read('../core/styles/parts/page-nav.css')
    ])

    expect(source).toContain("side.direction === 'previous' ? 'arrow-left' : 'arrow-right'")
    expect(source).toContain("className: 'ui-page-nav__icon'")
    expect(source).not.toContain('<path')
    expect(css).toContain('.ui-page-nav__icon:dir(rtl)')
    expect(css).toContain('.ui-page-nav__link[data-direction="next"]')
  })
})
