// @vitest-environment jsdom

import type { LumenHeadingLevel, LumenHeroLayout, LumenWorkspacePanelLayout } from '@santi020k/lumen-core'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test as it, test } from 'vitest'

import { Banner, InstallCommand } from './index.js'
import { Hero, PageHeader, SectionHeader, WorkspacePanel } from './server.js'

/** Simulates untyped JavaScript or MDX callers that bypass the TypeScript contract. */
const invalidLevel = (value: number): LumenHeadingLevel => value as LumenHeadingLevel

describe('PageHeader', () => {
  it('renders a header with only the title part by default', () => {
    const markup = renderToStaticMarkup(<PageHeader title="Projects" />)

    expect(markup).toBe(
      '<header class="ui-page-header" data-slot="page-header"><div class="ui-page-header__content" data-slot="page-header-content"><h1 class="ui-page-header__title" data-slot="page-header-title">Projects</h1></div></header>'
    )
  })

  it('renders every optional part in order', () => {
    const markup = renderToStaticMarkup(
      <PageHeader
        actions={<button type="button">New</button>}
        className="extra"
        description="Track every project."
        eyebrow="Workspace"
        leading={<span>AC</span>}
        title="Projects"
      >
        <nav aria-label="Project views">Tabs</nav>
      </PageHeader>
    )

    expect(markup).toContain('class="ui-page-header extra"')
    expect(markup).toContain(
      '<p class="ui-eyebrow ui-page-header__eyebrow" data-slot="page-header-eyebrow">Workspace</p>'
    )
    expect(markup).toContain(
      '<p class="ui-page-header__description" data-slot="page-header-description">Track every project.</p>'
    )

    const order = ['page-header-leading', 'page-header-content', 'page-header-actions', 'page-header-body'].map(slot =>
      markup.indexOf(`data-slot="${slot}"`)
    )

    expect(order.every(index => index > 0)).toBe(true)
    expect([...order].sort((first, second) => first - second)).toEqual(order)
  })

  it('selects and clamps the heading level', () => {
    expect(renderToStaticMarkup(<PageHeader headingLevel={3} title="A" />)).toContain('<h3 ')
    expect(renderToStaticMarkup(<PageHeader headingLevel={invalidLevel(9)} title="A" />)).toContain('<h6 ')
    expect(renderToStaticMarkup(<PageHeader headingLevel={invalidLevel(0)} title="A" />)).toContain('<h1 ')
    expect(renderToStaticMarkup(<PageHeader headingLevel={invalidLevel(Number.NaN)} title="A" />)).toContain('<h1 ')
  })

  it('omits empty optional parts', () => {
    const markup = renderToStaticMarkup(<PageHeader actions={false} description="" eyebrow={null} title="A" />)

    expect(markup).not.toContain('page-header-actions')
    expect(markup).not.toContain('page-header-description')
    expect(markup).not.toContain('page-header-eyebrow')
    expect(markup).not.toContain('page-header-body')
  })
})

describe('SectionHeader', () => {
  it('defaults to an h2 and renders no count', () => {
    const markup = renderToStaticMarkup(<SectionHeader title="Members" />)

    expect(markup).toBe(
      '<header class="ui-section-header" data-slot="section-header"><div class="ui-section-header__content" data-slot="section-header-content"><h2 class="ui-section-header__title" data-slot="section-header-title">Members</h2></div></header>'
    )
  })

  it('sizes card titles independently from their semantic heading level', () => {
    const markup = renderToStaticMarkup(<SectionHeader headingLevel={4} size="sm" title="Revenue" />)

    expect(markup).toContain('class="ui-section-header ui-section-header--sm"')
    expect(markup).toContain('<h4 ')
    expect(markup).not.toContain('size=')
    expect(renderToStaticMarkup(<SectionHeader headingLevel={4} size="md" title="Revenue" />)).not.toContain(
      'ui-section-header--sm'
    )
  })

  it('reads the count as part of the heading in parentheses', () => {
    const markup = renderToStaticMarkup(<SectionHeader count={12} headingLevel={3} title="Members" />)

    expect(markup).toContain(
      '<h3 class="ui-section-header__title" data-slot="section-header-title">Members<span class="ui-section-header__count" data-slot="section-header-count"><span class="ui-sr-only"> (</span>12<span class="ui-sr-only">)</span></span></h3>'
    )
  })

  it('keeps a zero count and skips a blank one', () => {
    expect(renderToStaticMarkup(<SectionHeader count={0} title="Members" />)).toContain('section-header-count')
    expect(renderToStaticMarkup(<SectionHeader count="  " title="Members" />)).not.toContain('section-header-count')
  })

  it('clamps invalid heading levels', () => {
    expect(renderToStaticMarkup(<SectionHeader headingLevel={invalidLevel(-1)} title="A" />)).toContain('<h1 ')
  })
})

describe('Hero', () => {
  it('labels a section by its heading and defaults to split', () => {
    const markup = renderToStaticMarkup(<Hero id="home" title="Ship it" />)

    expect(markup).toBe(
      '<section aria-labelledby="home-title" class="ui-hero ui-hero--split" data-layout="split" data-slot="hero" id="home"><div class="ui-hero__content" data-slot="hero-content"><h1 class="ui-hero__title" data-slot="hero-title" id="home-title">Ship it</h1></div></section>'
    )
    expect(markup).not.toContain('<header')
  })

  it('generates a title id when none is provided', () => {
    const markup = renderToStaticMarkup(<Hero title="Ship it" />)
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(markup)?.[1]

    expect(labelledBy).toBeTruthy()
    expect(markup).toContain(`id="${labelledBy ?? ''}"`)
  })

  it('renders actions, footnote, body, and aside parts', () => {
    const markup = renderToStaticMarkup(
      <Hero
        actions={<a href="/docs">Start</a>}
        aside={<img alt="Preview" src="/preview.png" />}
        description="Accessible primitives."
        eyebrow="New"
        footnote="pnpm add @santi020k/lumen"
        headingLevel={2}
        layout="centered"
        title="Ship it"
      >
        <p>Extra</p>
      </Hero>
    )

    expect(markup).toContain('class="ui-hero ui-hero--centered"')
    expect(markup).toContain('<h2 class="ui-hero__title"')

    for (const slot of [
      'hero-eyebrow',
      'hero-description',
      'hero-actions',
      'hero-footnote',
      'hero-body',
      'hero-aside'
    ]) {
      expect(markup).toContain(`data-slot="${slot}"`)
    }

    expect(markup.indexOf('hero-actions')).toBeLessThan(markup.indexOf('hero-footnote'))
    expect(markup.indexOf('hero-content')).toBeLessThan(markup.indexOf('hero-aside'))
  })

  it('renders the description part and a block footnote that can hold an InstallCommand', () => {
    const markup = renderToStaticMarkup(
      <Hero
        description="Accessible primitives."
        footnote={<InstallCommand command="pnpm add @santi020k/lumen" />}
        title="Ship it"
      />
    )
    const host = document.createElement('div')

    host.innerHTML = markup

    expect(host.querySelector('p.ui-hero__description[data-slot="hero-description"]')?.textContent).toBe(
      'Accessible primitives.'
    )
    expect(markup).not.toContain('lede')

    const footnote = host.querySelector('[data-slot="hero-footnote"]')

    expect(footnote?.tagName).toBe('DIV')
    expect(footnote?.querySelector(':scope > [role="group"].ui-install-command')).not.toBeNull()
  })

  it('skips whitespace-only text parts', () => {
    const markup = renderToStaticMarkup(<Hero description="  " eyebrow=" " footnote="" title="Ship it" />)

    expect(markup).not.toContain('hero-description')
    expect(markup).not.toContain('hero-eyebrow')
    expect(markup).not.toContain('hero-footnote')
  })

  it('falls back to split for an unknown layout', () => {
    const layout = 'stacked'

    expect(renderToStaticMarkup(<Hero layout={layout as LumenHeroLayout} title="A" />)).toContain('ui-hero--split')
  })
})

describe('WorkspacePanel', () => {
  it('renders a section named by its heading, with a stacked layout and a body without padding', () => {
    const markup = renderToStaticMarkup(
      <WorkspacePanel id="usage" title="Usage">
        <p>Chart</p>
      </WorkspacePanel>
    )

    expect(markup).toBe(
      '<section aria-labelledby="usage-title" class="ui-workspace-panel" data-layout="stack" data-slot="workspace-panel" id="usage">' +
        '<header class="ui-workspace-panel__header" data-slot="workspace-panel-header">' +
        '<div class="ui-workspace-panel__heading" data-slot="workspace-panel-heading">' +
        '<h2 class="ui-workspace-panel__title" data-slot="workspace-panel-title" id="usage-title">Usage</h2>' +
        '</div></header>' +
        '<div class="ui-workspace-panel__body" data-slot="workspace-panel-body"><p>Chart</p></div>' +
        '</section>'
    )
  })

  it('generates a title id when the panel has none', () => {
    const markup = renderToStaticMarkup(<WorkspacePanel title="Usage" />)
    const labelledBy = /aria-labelledby="([^"]+)"/u.exec(markup)?.[1]

    expect(labelledBy).toMatch(/-title$/u)
    expect(markup).toContain(`id="${labelledBy ?? ''}"`)
  })

  it('renders the description, actions, rail layout and padded body', () => {
    const markup = renderToStaticMarkup(
      <WorkspacePanel
        actions={<button type="button">Export</button>}
        className="extra"
        description="Requests in the last 30 days."
        headingLevel={3}
        layout="rail"
        padded
        title="Usage"
      >
        Cards
      </WorkspacePanel>
    )

    expect(markup).toContain('class="ui-workspace-panel extra"')
    expect(markup).toContain('data-layout="rail"')
    expect(markup).toContain('<h3 class="ui-workspace-panel__title"')
    expect(markup).toContain(
      '<p class="ui-workspace-panel__description" data-slot="workspace-panel-description">Requests in the last 30 days.</p>'
    )
    expect(markup).toContain(
      '<div class="ui-workspace-panel__actions" data-slot="workspace-panel-actions"><button type="button">Export</button></div>'
    )
    expect(markup).toContain(
      '<div class="ui-workspace-panel__body ui-workspace-panel__body--padded" data-slot="workspace-panel-body">Cards</div>'
    )
  })

  it('leaves out blank optional parts', () => {
    const markup = renderToStaticMarkup(<WorkspacePanel actions="" description="  " title="Usage" />)

    expect(markup).not.toContain('workspace-panel-description')
    expect(markup).not.toContain('workspace-panel-actions')
  })

  it.each(['grid', '', 'RAIL'])('falls back to the stacked layout for %j', layout => {
    expect(renderToStaticMarkup(<WorkspacePanel layout={layout as LumenWorkspacePanelLayout} title="A" />)).toContain(
      'data-layout="stack"'
    )
  })
})

test('renders sticky notices with their accessible name before hydration', () => {
  const html = renderToStaticMarkup(
    <Banner sticky aria-label="Archive">
      Read only
    </Banner>
  )
  expect(html).toContain('ui-banner--sticky')
  expect(html).toContain('aria-label="Archive"')
  expect(html).toContain('Read only')
  expect(renderToStaticMarkup(<Banner>News</Banner>)).not.toContain('ui-banner--sticky')
})

test('keeps section help out of the heading and binds each trigger to its own panel', () => {
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(
    <>
      <SectionHeader help="One" helpLabel="Learn more" title="First" />
      <SectionHeader help="Two" title="Second" />
      <SectionHeader help="<b>Text</b>" helpMode="inline" title="Third" />
      <SectionHeader help=" " title="Fourth" />
    </>
  )
  const triggers = [...container.querySelectorAll('button')]
  const ids = triggers.map(button => button.getAttribute('popovertarget'))
  expect(ids).toHaveLength(2)
  expect(new Set(ids).size).toBe(2)
  expect(ids).toEqual([...container.querySelectorAll('[popover]')].map(panel => panel.id))
  expect(triggers[0]?.textContent).toBe('Learn more')
  expect(container.querySelector('h2')?.textContent).toBe('First')
  expect(container.querySelector('details p')?.textContent).toBe('<b>Text</b>')
  expect(container.querySelector('b')).toBeNull()
})
