import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { Badge, StatusDot } from './index.js'

describe('StatusDot', () => {
  it('is decorative by default and follows the current color', () => {
    const markup = renderToStaticMarkup(<StatusDot />)

    expect(markup).toBe('<span aria-hidden="true" class="ui-status-dot" data-tone="current"></span>')
  })

  it('treats an empty or whitespace label as no label', () => {
    for (const label of ['', '   ']) {
      expect(renderToStaticMarkup(<StatusDot label={label} />)).toBe(
        '<span aria-hidden="true" class="ui-status-dot" data-tone="current"></span>'
      )
    }
  })

  it('exposes an accessible name when labelled', () => {
    const markup = renderToStaticMarkup(<StatusDot label="Live" tone="success" />)

    expect(markup).toContain('role="img"')
    expect(markup).toContain('aria-label="Live"')
    expect(markup).not.toContain('aria-hidden')
    expect(markup).toContain('ui-status-dot--success')
  })

  it('adds the pulse modifier and merges consumer classes', () => {
    const markup = renderToStaticMarkup(<StatusDot className="extra" pulse tone="danger" />)

    expect(markup).toContain('class="ui-status-dot ui-status-dot--danger ui-status-dot--pulse extra"')
  })

  it('composes inside Badge without hiding the badge text', () => {
    const markup = renderToStaticMarkup(
      <Badge variant="success">
        <StatusDot pulse />
        Operational
      </Badge>
    )

    expect(markup).toBe(
      '<span class="ui-badge ui-badge--success" data-variant="success"><span aria-hidden="true" class="ui-status-dot ui-status-dot--pulse" data-tone="current"></span>Operational</span>'
    )
  })
})
