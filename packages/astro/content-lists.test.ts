import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

import { declarationsFor } from './css-test-helpers.mjs'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

const components = [
  ['Steps', 'steps'],
  ['StepsItem', 'steps-item'],
  ['FeatureGrid', 'feature-grid'],
  ['FeatureGridItem', 'feature-grid-item']
] as const

describe('Steps and FeatureGrid', () => {
  it.each(components)('%s is exported and imports its own stylesheet', async (name, slug) => {
    const [index, source] = await Promise.all([read('./index.ts'), read(`./components/${name}.astro`)])

    expect(index).toContain(`export { default as ${name} } from './components/${name}.astro'`)
    expect(source).toContain(`import '../styles/components/${slug}.css'`)
  })

  it('Steps renders an ordered list that maps start to the native attribute and the counter', async () => {
    const source = await read('./components/Steps.astro')

    expect(source).toContain('<ol\n')
    expect(source).toContain('role="list"')
    expect(source).toContain('start={resolvedStart === 1 ? undefined : resolvedStart}')
    expect(source).toContain(`\`--ui-steps-offset:\${counterOffset}\``)
    expect(source).toContain(`\`ui-steps--\${resolvedLayout}\``)
  })

  it('StepsItem hides the marker through the shared rule and resolves the heading level', async () => {
    const source = await read('./components/StepsItem.astro')

    expect(source).toContain('<li\n')
    expect(source).toContain('isLumenStepsMarkerHidden({ announceMarker, hasMarker })')
    expect(source).toContain("aria-hidden={markerHidden ? 'true' : undefined}")
    expect(source).toContain(`const Heading = \`h\${resolveLumenHeadingLevel(headingLevel, 3)}\` as const`)
    // An automatic marker must render empty so the CSS counter fills it.
    expect(source).toMatch(/data-slot="steps-marker">{hasMarker && <slot name="marker">{marker}<\/slot>}<\/span>/)
  })

  it('FeatureGrid renders an unordered list with column and variant classes', async () => {
    const source = await read('./components/FeatureGrid.astro')

    expect(source).toContain('<ul\n')
    expect(source).toContain('role="list"')
    expect(source).toContain(`\`ui-feature-grid--columns-\${resolvedColumns}\``)
    expect(source).toContain(`\`ui-feature-grid--\${resolvedVariant}\``)
  })

  it('FeatureGridItem keeps markers decorative and links the title', async () => {
    const source = await read('./components/FeatureGridItem.astro')

    expect(source).toContain('<span aria-hidden="true" class="ui-feature-grid__icon" data-slot="feature-grid-icon">')
    expect(source).toContain('<span aria-hidden="true" class="ui-feature-grid__index" data-slot="feature-grid-index">')
    expect(source).toContain('<a class="ui-feature-grid__link" data-slot="feature-grid-link" href={href}>')
    expect(source).toContain(`const Heading = \`h\${resolveLumenHeadingLevel(headingLevel, 3)}\` as const`)
  })

  it('Astro and React share part classes and slots', async () => {
    const react = await read('../react/src/server-components.tsx')
    const astro = (await Promise.all(components.map(([name]) => read(`./components/${name}.astro`)))).join('\n')

    for (const [className, slot] of [
      ['ui-steps__marker', 'steps-marker'],
      ['ui-steps__content', 'steps-content'],
      ['ui-steps__title', 'steps-title'],
      ['ui-steps__body', 'steps-body'],
      ['ui-feature-grid__icon', 'feature-grid-icon'],
      ['ui-feature-grid__index', 'feature-grid-index'],
      ['ui-feature-grid__title', 'feature-grid-title'],
      ['ui-feature-grid__link', 'feature-grid-link'],
      ['ui-feature-grid__description', 'feature-grid-description'],
      ['ui-feature-grid__body', 'feature-grid-body']
    ] as const) {
      expect(astro).toContain(`class="${className}" data-slot="${slot}"`)
      expect(react).toMatch(new RegExp(`className(?:=|: )["']${className}["']`))
      expect(react).toMatch(new RegExp(`'data-slot'(?:=|: )["']${slot}["']|data-slot="${slot}"`))
    }
  })

  it('the rail connector and counter live in the shared stylesheet', async () => {
    const css = await read('../core/styles/parts/steps.css')

    expect(css).toContain('counter-reset: ui-steps var(--ui-steps-offset, 0);')
    expect(css).toContain('counter-increment: ui-steps;')
    for (const marker of ['.ui-steps__marker:empty::before', '.ui-steps [data-slot="steps-marker"]:empty::before']) {
      expect(declarationsFor(css, marker)).toContain('content: counter(ui-steps);')
    }

    for (const rail of [
      '.ui-steps--rail > .ui-steps__item:not(:last-child)::before',
      '.ui-steps--rail > [data-slot="steps-item"]:not(:last-child)::before'
    ]) {
      expect(declarationsFor(css, rail)).toContain('content: "";')
      expect(declarationsFor(css, rail, '@media (forced-colors: active)')).toContain('background: CanvasText;')
    }

    expect(css).not.toContain('animation')
  })

  it('FeatureGrid caps columns and collapses without media queries', async () => {
    const css = await read('../core/styles/parts/feature-grid.css')

    for (const columns of [2, 3, 4]) {
      expect(css).toMatch(
        new RegExp(`\\.ui-feature-grid--columns-${columns} {\\s*--ui-feature-grid-columns: ${columns};`)
      )
    }

    expect(css).toMatch(/repeat\(\s*auto-fill,/u)
    expect(css).not.toContain('@media (min-width')
  })
})
