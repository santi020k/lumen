import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { Callout, FloatingBadge } from './index.js'

describe('Callout', () => {
  it('renders its content directly without a label', () => {
    expect(renderToStaticMarkup(<Callout>Read the guide.</Callout>)).toBe(
      '<aside class="ui-callout">Read the guide.</aside>'
    )
    expect(renderToStaticMarkup(<Callout label="">Read the guide.</Callout>)).toBe(
      '<aside class="ui-callout">Read the guide.</aside>'
    )
  })

  it('puts the label above one block that holds the inline content', () => {
    const markup = renderToStaticMarkup(
      <Callout label="Compatibility">
        Requires <code>dir</code> support.
      </Callout>
    )

    expect(markup).toBe(
      '<aside class="ui-callout"><p class="ui-callout__label">Compatibility</p><div class="ui-callout__content">Requires <code>dir</code> support.</div></aside>'
    )
  })
})

describe('FloatingBadge', () => {
  it('leaves the position to the page until it has a placement', () => {
    expect(renderToStaticMarkup(<FloatingBadge>3</FloatingBadge>)).toBe('<span class="ui-floating-badge">3</span>')
  })

  it.each(['top-start', 'top-end', 'bottom-start', 'bottom-end'] as const)('pins itself to %s', placement => {
    expect(renderToStaticMarkup(<FloatingBadge placement={placement}>3</FloatingBadge>)).toBe(
      `<span class="ui-floating-badge ui-floating-badge--${placement}" data-placement="${placement}">3</span>`
    )
  })
})
