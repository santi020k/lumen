import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { Button } from './editorial-controls.js'

const variants = [
  'default',
  'secondary',
  'outline',
  'ghost',
  'link',
  'destructive',
  'soft',
  'dashed',
  'raised',
  'wave',
  'iris',
  'orbit',
  'shine',
  'launch'
] as const
const tones = ['danger', 'success'] as const

describe('Button semantic tone', () => {
  it.each(variants)('keeps %s prominence independent of semantic color', variant => {
    for (const tone of tones) {
      const html = renderToStaticMarkup(
        <Button tone={tone} variant={variant}>
          Review request
        </Button>
      )

      expect(html).toContain(`ui-button--${variant}`)
      expect(html).toContain(`ui-button--tone-${tone}`)
      expect(html).not.toContain(' tone=')
      expect(html).toContain('Review request')
    }
  })

  it('preserves legacy destructive styling when tone is omitted', () => {
    const html = renderToStaticMarkup(<Button variant="destructive">Delete</Button>)

    expect(html).toContain('ui-button--destructive')
    expect(html).not.toContain('ui-button--tone-')
  })

  it('keeps the default variant and radius when variant and shape are omitted', () => {
    const html = renderToStaticMarkup(<Button>Save</Button>)

    expect(html).toContain('class="ui-button ui-button--default ui-button--default-size"')
    expect(html).not.toContain('ui-button--pill')
    expect(html).not.toContain(' shape=')
  })

  it('adds the pill shape after the size without leaking the prop', () => {
    const html = renderToStaticMarkup(
      <Button shape="pill" size="sm" variant="soft">
        Follow
      </Button>
    )

    expect(html).toContain('class="ui-button ui-button--soft ui-button--sm ui-button--pill"')
    expect(html).not.toContain(' shape=')
  })

  it('applies the pill shape to a slotted child', () => {
    const html = renderToStaticMarkup(
      <Button asChild shape="pill" variant="dashed">
        <a href="/add">Add</a>
      </Button>
    )

    expect(html).toContain('ui-button--dashed')
    expect(html).toContain('ui-button--pill')
    expect(html).not.toContain(' shape=')
  })

  it('preserves pending semantics on a quiet semantic action', () => {
    const html = renderToStaticMarkup(
      <Button loading tone="danger" variant="ghost">
        Removing
      </Button>
    )

    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('aria-disabled="true"')
    expect(html).not.toContain(' disabled=""')
    expect(html).toContain('ui-button--tone-danger')
  })

  it('supports slotted actions without leaking the tone prop', () => {
    const html = renderToStaticMarkup(
      <Button asChild tone="success" variant="outline">
        <a href="/review">Review</a>
      </Button>
    )

    expect(html).toContain('href="/review"')
    expect(html).toContain('ui-button--tone-success')
    expect(html).not.toContain(' tone=')
  })
})
