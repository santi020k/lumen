import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { Avatar, Badge, Progress } from './index.js'
import { Badge as ServerBadge, Progress as ServerProgress } from './server.js'

describe('Avatar size', () => {
  it('adds a class for sm and lg and none for the default md size', () => {
    expect(renderToStaticMarkup(<Avatar fallback="AL" size="sm" />)).toBe(
      '<span class="ui-avatar ui-avatar--sm"><span>AL</span></span>'
    )
    expect(renderToStaticMarkup(<Avatar fallback="AL" size="lg" className="owner" />)).toBe(
      '<span class="ui-avatar ui-avatar--lg owner"><span>AL</span></span>'
    )
    expect(renderToStaticMarkup(<Avatar fallback="AL" size="md" />)).toBe(
      '<span class="ui-avatar"><span>AL</span></span>'
    )
    expect(renderToStaticMarkup(<Avatar fallback="AL" />)).toBe('<span class="ui-avatar"><span>AL</span></span>')
  })
})

describe('Badge info tone and dot', () => {
  it('renders the info variant', () => {
    expect(renderToStaticMarkup(<Badge variant="info">Beta</Badge>)).toBe(
      '<span class="ui-badge ui-badge--info" data-variant="info">Beta</span>'
    )
  })

  it('leads the label with a decorative status dot', () => {
    expect(
      renderToStaticMarkup(
        <Badge dot variant="success">
          Active
        </Badge>
      )
    ).toBe(
      '<span class="ui-badge ui-badge--success" data-variant="success"><span aria-hidden="true" class="ui-status-dot"></span>Active</span>'
    )
    expect(renderToStaticMarkup(<Badge>Active</Badge>)).toBe(
      '<span class="ui-badge ui-badge--default" data-variant="default">Active</span>'
    )
  })

  it('renders identical markup from the server entry', () => {
    expect(renderToStaticMarkup(<ServerBadge dot variant="info" />)).toBe(
      renderToStaticMarkup(<Badge dot variant="info" />)
    )
  })
})

describe('Progress value', () => {
  it('keeps the plain markup without showValue, even with a value label', () => {
    const plain =
      '<div aria-valuemax="100" aria-valuemin="0" aria-valuenow="40" class="ui-progress" role="progressbar"><span class="ui-progress__bar" data-slot="progress-indicator" style="width:40%"></span></div>'

    expect(renderToStaticMarkup(<Progress value={40} />)).toBe(plain)
    expect(renderToStaticMarkup(<Progress value={40} valueLabel="4 of 10" />)).toBe(plain)
  })

  it('shows the rounded percentage beside a track without changing the progressbar semantics', () => {
    expect(renderToStaticMarkup(<Progress aria-label="Upload" max={8} showValue value={1} />)).toBe(
      '<div aria-valuemax="8" aria-valuemin="0" aria-valuenow="1" class="ui-progress ui-progress--with-value" role="progressbar" aria-label="Upload"><span class="ui-progress__track"><span class="ui-progress__bar" data-slot="progress-indicator" style="width:12.5%"></span></span><span aria-hidden="true" class="ui-progress__value">13%</span></div>'
    )
  })

  it('uses the value label as visible text and aria-valuetext', () => {
    const markup = renderToStaticMarkup(<Progress showValue value={4} max={10} valueLabel="4 of 10 steps" />)

    expect(markup).toContain('aria-valuetext="4 of 10 steps"')
    expect(markup).toContain('<span aria-hidden="true" class="ui-progress__value">4 of 10 steps</span>')
    expect(renderToStaticMarkup(<ServerProgress showValue value={4} max={10} valueLabel="4 of 10 steps" />)).toBe(
      markup
    )
  })

  it('treats an empty value label as unset, like Elements', () => {
    expect(renderToStaticMarkup(<Progress showValue value={4} max={10} valueLabel="" />)).toBe(
      renderToStaticMarkup(<Progress showValue value={4} max={10} />)
    )
  })
})
