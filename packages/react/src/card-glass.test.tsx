import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, expectTypeOf, test as it } from 'vitest'

import { Card, type CardProps } from './server-components.js'

describe('Card glass contract', () => {
  it('renders the glass surface from the glass prop', () => {
    expect(renderToStaticMarkup(createElement(Card, { glass: true }, 'Glass'))).toBe(
      '<div class="ui-card ui-card--comfortable ui-card--glass" data-density="comfortable" data-slot="card" data-variant="default">Glass</div>'
    )
    expect(renderToStaticMarkup(createElement(Card, { glass: 'subtle' }, 'Glass'))).toContain(
      'ui-card--glass ui-glass-subtle'
    )
    expect(renderToStaticMarkup(createElement(Card, { glass: 'strong', variant: 'interactive' }, 'Glass'))).toContain(
      'ui-card--interactive ui-card--glass ui-glass-strong'
    )
  })

  it('no longer types or renders variant="glass" as a glass surface', () => {
    expectTypeOf<NonNullable<CardProps['variant']>>().toEqualTypeOf<'default' | 'interactive' | 'muted' | 'unstyled'>()

    const markup = renderToStaticMarkup(createElement(Card, null, 'Plain'))

    expect(markup).not.toContain('ui-card--glass')
  })
})
