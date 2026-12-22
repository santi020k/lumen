import { readFile } from 'node:fs/promises'

import { lumenStylingContracts } from '@santi020k/lumen-core'
import { describe, expect, test as it, test } from 'vitest'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

const components = [
  ['PageHeader', 'page-header', 'header', 1],
  ['SectionHeader', 'section-header', 'header', 2],
  ['Hero', 'hero', 'section', 1]
] as const

describe('PageHeader, SectionHeader, and Hero', () => {
  it.each(components)('%s is exported and imports only its own stylesheet', async (name, slug) => {
    const [index, source] = await Promise.all([read('./index.ts'), read(`./components/${name}.astro`)])

    expect(index).toContain(`export { default as ${name} } from './components/${name}.astro'`)
    expect(source).toContain(`import '../styles/components/${slug}.css'`)
  })

  it.each(components)('%s exposes its published styling hooks and uses preset typography', async (name, slug) => {
    const [source, css] = await Promise.all([
      read(`./components/${name}.astro`),
      read(`../core/styles/parts/${slug}.css`)
    ])
    const contract = lumenStylingContracts[name]

    expect(contract.rootSlot).toBe(slug)
    for (const slot of [contract.rootSlot, ...contract.parts]) expect(source).toContain(`data-slot="${slot}"`)
    for (const property of contract.customProperties) expect(css).toContain(`var(${property},`)
    expect(css).toContain('var(--ui-heading-weight,')
    expect(css).toContain('var(--ui-heading-tracking,')
  })

  it.each(components)('%s resolves its heading level with default %s', async (name, _slug, element, level) => {
    const source = await read(`./components/${name}.astro`)

    expect(source).toContain(`const Heading = \`h\${resolveLumenHeadingLevel(headingLevel, ${level})}\` as const`)
    expect(source).toContain(`<${element}\n`)
  })

  it.each(components)('%s renders optional parts only when provided', async (name, slug) => {
    const source = await read(`./components/${name}.astro`)

    expect(source).toContain(`'ui-${slug}'`)
    expect(source).toContain(`data-slot="${slug}-title"`)
    expect(source).toContain('{hasEyebrow && (')
    expect(source).toContain("{Astro.slots.has('actions') && (")
    expect(source).toContain("{Astro.slots.has('default') && (")
  })

  it('PageHeader and SectionHeader share part classes and slots with React', async () => {
    const react = await read('../react/src/server-components.tsx')

    for (const [name, slug] of [
      ['PageHeader', 'page-header'],
      ['SectionHeader', 'section-header']
    ] as const) {
      const source = await read(`./components/${name}.astro`)

      for (const part of ['leading', 'content', 'title', 'description', 'actions', 'body']) {
        expect(source).toContain(`class="ui-${slug}__${part}" data-slot="${slug}-${part}"`)
        expect(react).toContain(`${part}: 'ui-${slug}__${part}'`)
      }

      expect(source).toContain(`class="ui-eyebrow ui-${slug}__eyebrow" data-slot="${slug}-eyebrow"`)
      expect(react).toContain(`eyebrow: 'ui-eyebrow ui-${slug}__eyebrow'`)
    }
  })

  it('SectionHeader offers compact styling without changing its heading resolver', async () => {
    const source = await read('./components/SectionHeader.astro')

    expect(source).toContain('size?: LumenSectionHeaderSize')
    expect(source).toContain("resolveLumenSectionHeaderSize(size) === 'sm' && 'ui-section-header--sm'")
    expect(source).toContain('resolveLumenHeadingLevel(headingLevel, 2)')
  })

  it('SectionHeader reads the count inside the heading', async () => {
    const source = await read('./components/SectionHeader.astro')

    const heading = source.slice(source.indexOf('<Heading'), source.indexOf('</Heading>'))

    expect(heading).toContain('<span class="ui-section-header__count" data-slot="section-header-count">')
    expect(heading).toMatch(/<span class="ui-sr-only"> \(<\/span>\s*{countText}\s*<span class="ui-sr-only">\)<\/span>/)
  })

  it('Hero is a labelled section, not a header landmark', async () => {
    const source = await read('./components/Hero.astro')

    expect(source).not.toContain('<header')
    expect(source).toContain('aria-labelledby={titleId}')
    expect(source).toContain('id={titleId}')
    expect(source).toContain(`\`ui-hero--\${resolvedLayout}\``)
    expect(source).toContain("{Astro.slots.has('aside') && (")
    expect(source).toContain('{hasFootnote && (')
  })

  it('Hero renders the footnote in a div so it can hold an InstallCommand group', async () => {
    const source = await read('./components/Hero.astro')

    expect(source).toContain(
      '<div class="ui-hero__footnote" data-slot="hero-footnote"><slot name="footnote">{footnote}</slot></div>'
    )
    expect(source).not.toMatch(/<p[^>]*hero-footnote/u)
  })

  it('Hero names its supporting paragraph description, like PageHeader and SectionHeader', async () => {
    const [source, react, css] = await Promise.all([
      read('./components/Hero.astro'),
      read('../react/src/server-components.tsx'),
      read('../core/styles/parts/hero.css')
    ])

    expect(source).toContain(
      '<p class="ui-hero__description" data-slot="hero-description"><slot name="description">{description}</slot></p>'
    )
    expect(react).toMatch(
      /<p className="ui-hero__description" data-slot="hero-description">\s*\{description\}\s*<\/p>/u
    )
    expect(css).toContain('.ui-hero [data-slot="hero-description"]')

    for (const text of [source, react, css]) expect(text).not.toMatch(/lede/u)
  })

  it('Hero keeps the split layout behind a container query', async () => {
    const css = await read('../core/styles/parts/hero.css')

    expect(css).toMatch(/@container ui-hero \(min-width: 64rem\)\s*{\s*\.ui-hero--split > \.ui-hero__content/)
    expect(css).not.toContain('animation')
  })
})

describe('WorkspacePanel', () => {
  it('is exported, imports its stylesheet and exposes its published parts', async () => {
    const [index, source] = await Promise.all([read('./index.ts'), read('./components/WorkspacePanel.astro')])
    const contract = lumenStylingContracts.WorkspacePanel

    expect(index).toContain("export { default as WorkspacePanel } from './components/WorkspacePanel.astro'")
    expect(source).toContain("import '../styles/components/workspace-panel.css'")
    for (const slot of [contract.rootSlot, ...contract.parts]) expect(source).toContain(`data-slot="${slot}"`)
  })

  it('is a section named by its own heading', async () => {
    const source = await read('./components/WorkspacePanel.astro')

    expect(source).toContain('<section\n')
    expect(source).toContain('aria-labelledby={titleId}')
    expect(source).toContain('id={titleId}')
    expect(source).toContain("createLumenAstroRenderId(Astro.request, 'ui-workspace-panel')")
    expect(source).toContain('resolveLumenHeadingLevel(headingLevel, 2)')
  })

  it('resolves its layout and body classes through core', async () => {
    const source = await read('./components/WorkspacePanel.astro')

    expect(source).toContain('data-layout={resolvedLayout}')
    expect(source).toContain('resolveLumenWorkspacePanelLayout(layout)')
    expect(source).toContain('class:list={getLumenWorkspacePanelBodyClasses(padded)}')
  })

  it('renders the description and actions only when provided', async () => {
    const source = await read('./components/WorkspacePanel.astro')

    expect(source).toContain('{hasDescription && (')
    expect(source).toContain("{Astro.slots.has('actions') && (")
  })

  it('shares part classes with React', async () => {
    const [source, react] = await Promise.all([
      read('./components/WorkspacePanel.astro'),
      read('../react/src/server-components.tsx')
    ])

    for (const part of ['header', 'heading', 'description', 'actions']) {
      expect(source).toContain(`class="ui-workspace-panel__${part}" data-slot="workspace-panel-${part}"`)
      expect(react).toContain(`className="ui-workspace-panel__${part}" data-slot="workspace-panel-${part}"`)
    }
  })
})

test('provides native section help controls without requiring a runtime', async () => {
  const source = await read('./components/SectionHeader.astro')
  expect(source).toContain('<details><summary>{hint.label}</summary>')
  expect(source).toContain('popovertarget={hintId}')
  expect(source).toContain('id={hintId} popover="auto"')
})
