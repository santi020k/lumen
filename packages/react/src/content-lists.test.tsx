import type { LumenFeatureGridColumns, LumenHeadingLevel, LumenStepsLayout } from '@santi020k/lumen-core'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test as it } from 'vitest'

import { FeatureGrid, FeatureGridItem, Steps, StepsItem } from './server.js'

/** Simulates untyped JavaScript or MDX callers that bypass the TypeScript contract. */
const invalidLevel = (value: number): LumenHeadingLevel => value as LumenHeadingLevel

const invalidColumns = (value: number): LumenFeatureGridColumns => value as LumenFeatureGridColumns

const invalidLayout = (value: string): LumenStepsLayout => value as LumenStepsLayout

describe('Steps', () => {
  it('renders an ordered list with list semantics kept under list-style: none', () => {
    const markup = renderToStaticMarkup(
      <Steps>
        <StepsItem title="Install" />
      </Steps>
    )

    expect(markup).toBe(
      '<ol class="ui-steps ui-steps--list" data-layout="list" data-slot="steps" role="list">' +
        '<li class="ui-steps__item" data-slot="steps-item">' +
        '<span aria-hidden="true" class="ui-steps__marker" data-slot="steps-marker"></span>' +
        '<div class="ui-steps__content" data-slot="steps-content"><h3 class="ui-steps__title" data-slot="steps-title">Install</h3></div>' +
        '</li></ol>'
    )
  })

  it('maps start to the native attribute and the counter offset', () => {
    const markup = renderToStaticMarkup(<Steps start={4} style={{ color: 'red' }} />)

    expect(markup).toContain('start="4"')
    expect(markup).toContain('style="color:red;--ui-steps-offset:3"')
  })

  it('omits start and the offset for the default and for invalid values', () => {
    for (const markup of [
      renderToStaticMarkup(<Steps />),
      ...[1, Number.NaN, 5_000_000].map(start => renderToStaticMarkup(<Steps start={start} />))
    ]) {
      expect(markup).not.toContain('start=')
      expect(markup).not.toContain('--ui-steps-offset')
    }
  })

  it('maps layout to classes and falls back to list', () => {
    expect(renderToStaticMarkup(<Steps layout="rail" />)).toContain('class="ui-steps ui-steps--rail"')
    expect(renderToStaticMarkup(<Steps layout={invalidLayout('timeline')} />)).toContain(
      'class="ui-steps ui-steps--list"'
    )
  })
})

describe('StepsItem', () => {
  it('renders a custom marker hidden from assistive technology by default', () => {
    const markup = renderToStaticMarkup(<StepsItem marker="01" title="Install" />)

    expect(markup).toContain('<span aria-hidden="true" class="ui-steps__marker" data-slot="steps-marker">01</span>')
  })

  it('announces a custom marker only when asked', () => {
    expect(renderToStaticMarkup(<StepsItem announceMarker marker="Optional" title="Theme" />)).toContain(
      '<span class="ui-steps__marker" data-slot="steps-marker">Optional</span>'
    )
    expect(renderToStaticMarkup(<StepsItem announceMarker title="Theme" />)).toContain(
      '<span aria-hidden="true" class="ui-steps__marker" data-slot="steps-marker"></span>'
    )
  })

  it('keeps the automatic marker empty so CSS shows the counter', () => {
    expect(renderToStaticMarkup(<StepsItem marker="" title="A" />)).toContain('data-slot="steps-marker"></span>')
  })

  it('selects and clamps the title heading level', () => {
    expect(renderToStaticMarkup(<StepsItem headingLevel={2} title="A" />)).toContain('<h2 ')
    expect(renderToStaticMarkup(<StepsItem headingLevel={invalidLevel(9)} title="A" />)).toContain('<h6 ')
    expect(renderToStaticMarkup(<StepsItem headingLevel={invalidLevel(Number.NaN)} title="A" />)).toContain('<h3 ')
  })

  it('wraps body content and omits empty parts', () => {
    const markup = renderToStaticMarkup(
      <StepsItem className="extra" title="Install">
        <code>pnpm add</code>
      </StepsItem>
    )

    expect(markup).toContain('class="ui-steps__item extra"')
    expect(markup).toContain('<div class="ui-steps__body" data-slot="steps-body"><code>pnpm add</code></div>')
    expect(renderToStaticMarkup(<StepsItem title="">{null}</StepsItem>)).not.toMatch(/steps-title|steps-body/)
  })
})

describe('FeatureGrid', () => {
  it('renders an unordered list with default columns and variant', () => {
    expect(renderToStaticMarkup(<FeatureGrid />)).toBe(
      '<ul class="ui-feature-grid ui-feature-grid--columns-3 ui-feature-grid--plain" data-columns="3" data-slot="feature-grid" data-variant="plain" role="list"></ul>'
    )
  })

  it('maps columns and variant to classes, clamping columns', () => {
    expect(renderToStaticMarkup(<FeatureGrid columns={4} variant="card" />)).toContain(
      'class="ui-feature-grid ui-feature-grid--columns-4 ui-feature-grid--card"'
    )
    expect(renderToStaticMarkup(<FeatureGrid columns={invalidColumns(1)} />)).toContain('ui-feature-grid--columns-2')
    expect(renderToStaticMarkup(<FeatureGrid columns={invalidColumns(9)} />)).toContain('ui-feature-grid--columns-4')
  })
})

describe('FeatureGridItem', () => {
  it('renders the title heading, description, and body in order', () => {
    const markup = renderToStaticMarkup(
      <FeatureGridItem description="One source." index="01" title="Tokens">
        <a href="/more">More</a>
      </FeatureGridItem>
    )

    expect(markup).toBe(
      '<li class="ui-feature-grid__item" data-slot="feature-grid-item">' +
        '<span aria-hidden="true" class="ui-feature-grid__index" data-slot="feature-grid-index">01</span>' +
        '<h3 class="ui-feature-grid__title" data-slot="feature-grid-title">Tokens</h3>' +
        '<p class="ui-feature-grid__description" data-slot="feature-grid-description">One source.</p>' +
        '<div class="ui-feature-grid__body" data-slot="feature-grid-body"><a href="/more">More</a></div>' +
        '</li>'
    )
  })

  it('prefers a decorative icon over the index', () => {
    const markup = renderToStaticMarkup(<FeatureGridItem icon={<svg />} index="01" title="Tokens" />)

    expect(markup).toContain(
      '<span aria-hidden="true" class="ui-feature-grid__icon" data-slot="feature-grid-icon"><svg></svg></span>'
    )
    expect(markup).not.toContain('feature-grid-index')
  })

  it('links the title when href is set', () => {
    expect(renderToStaticMarkup(<FeatureGridItem href="/docs" title="Docs" />)).toContain(
      '<h3 class="ui-feature-grid__title" data-slot="feature-grid-title"><a class="ui-feature-grid__link" data-slot="feature-grid-link" href="/docs">Docs</a></h3>'
    )
  })

  it('selects and clamps the title heading level', () => {
    expect(renderToStaticMarkup(<FeatureGridItem headingLevel={4} title="A" />)).toContain('<h4 ')
    expect(renderToStaticMarkup(<FeatureGridItem headingLevel={invalidLevel(0)} title="A" />)).toContain('<h1 ')
  })
})
