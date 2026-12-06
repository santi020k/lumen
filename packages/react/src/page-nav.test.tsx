import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { PageNav } from './index.js'

const previous = { href: '/docs/install/', title: 'Install' }
const next = { href: '/docs/theming/', title: 'Theming' }

describe('PageNav', () => {
  it('renders a named nav with previous and next links in reading order', () => {
    const markup = renderToStaticMarkup(<PageNav next={next} previous={previous} />)

    expect(markup).toMatch(/^<nav aria-label="Previous and next pages" class="ui-page-nav" data-slot="page-nav">/u)
    expect(markup.indexOf('rel="prev"')).toBeLessThan(markup.indexOf('rel="next"'))
    expect(markup).toContain(
      '<a class="ui-page-nav__link" data-direction="previous" data-slot="page-nav-previous" href="/docs/install/" rel="prev">'
    )
    expect(markup).toContain('<span>Previous</span></span><span class="ui-page-nav__title">Install</span>')
    expect(markup).toContain('data-direction="next" data-slot="page-nav-next" href="/docs/theming/" rel="next"')
  })

  it('renders either side alone', () => {
    const onlyNext = renderToStaticMarkup(<PageNav next={next} />)

    expect(onlyNext).not.toContain('rel="prev"')
    expect(onlyNext).toContain('rel="next"')

    const onlyPrevious = renderToStaticMarkup(<PageNav previous={previous} />)

    expect(onlyPrevious).toContain('rel="prev"')
    expect(onlyPrevious).not.toContain('rel="next"')
  })

  it('omits unsafe or untitled links', () => {
    const markup = renderToStaticMarkup(
      <PageNav next={{ href: 'javascript:alert(1)', title: 'Bad' }} previous={{ href: '/a', title: '  ' }} />
    )

    expect(markup).not.toContain('<a')
    expect(markup).not.toContain('javascript:')
  })

  it('localizes labels, honors aria-label, and shows position text', () => {
    const markup = renderToStaticMarkup(
      <PageNav
        aria-label="Serie"
        labels={{ label: 'Chapters', next: 'Siguiente', previous: 'Anterior' }}
        next={next}
        position="Parte 2 de 5"
        previous={previous}
      />
    )

    expect(markup).toContain('aria-label="Serie"')
    expect(markup).toContain('<span>Anterior</span>')
    expect(markup).toContain('<span>Siguiente</span>')
    expect(markup).toContain('<p class="ui-page-nav__position" data-slot="page-nav-position">Parte 2 de 5</p>')
  })

  it('hides decorative arrows from assistive technology', () => {
    const markup = renderToStaticMarkup(<PageNav next={next} previous={previous} />)

    expect(
      markup.match(/<svg aria-hidden="true" class="ui-icon__svg lucide-arrow-(?:left|right) ui-page-nav__icon"/gu)
    ).toHaveLength(2)
    expect(markup).toContain('lucide-arrow-left ui-page-nav__icon')
    expect(markup).toContain('lucide-arrow-right ui-page-nav__icon')
  })
})
