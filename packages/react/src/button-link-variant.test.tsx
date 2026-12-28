import {
  type LumenButtonLinkVariant,
  lumenButtonLinkPresets as links,
  lumenButtonLinkVariants
} from '@santi020k/lumen-core'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test as it } from 'vitest'

import { ButtonLink } from './components.js'

/** Simulates untyped JavaScript or MDX callers that bypass the TypeScript contract. */
const invalidVariant = (value: string): LumenButtonLinkVariant => value as LumenButtonLinkVariant

const render = (variant: LumenButtonLinkVariant): string =>
  renderToStaticMarkup(
    <ButtonLink href="/blog/rss.xml" variant={variant}>
      RSS feed
    </ButtonLink>
  )

describe('ButtonLink variant', () => {
  it.each(lumenButtonLinkVariants.filter(variant => variant !== 'unstyled'))('styles %s as a button', variant => {
    const html = render(variant)

    expect(html).toContain(`ui-button ui-button--${variant}`)
    // Height comes from the shared Button token, so a ButtonLink lines up with the Buttons beside it.
    expect(html).not.toContain('min-h-11')
  })

  it('keeps unstyled links free of button styling', () => {
    const html = render('unstyled')

    expect(html).toContain('ui-button-link--unstyled')
    expect(html).not.toContain('ui-button ')
  })

  it.each(['destructive', 'link', 'default', 'Primary', ''])('renders unknown %j with the primary style', value => {
    const html = render(invalidVariant(value))

    expect(html).toContain('ui-button ui-button--primary')
    expect(html).not.toContain(`ui-button--${value} `)
  })
})

const anchorAttribute = (html: string, name: string): string | null => {
  const tag = html.slice(0, html.indexOf('>') + 1)
  const marker = ` ${name}="`
  const start = tag.indexOf(marker)

  if (start === -1) return null

  const valueStart = start + marker.length

  return tag.slice(valueStart, tag.indexOf('"', valueStart))
}

describe('ButtonLink showArrow and newTab', () => {
  it('renders no arrow, target or rel by default', () => {
    const html = renderToStaticMarkup(<ButtonLink href="/docs">Docs</ButtonLink>)

    expect(html).not.toContain('<svg')
    expect(anchorAttribute(html, 'target')).toBeNull()
    expect(anchorAttribute(html, 'rel')).toBeNull()
    expect(html).not.toMatch(/\s(?:newTab|showArrow)=/i)
  })

  it('draws a decorative arrow-right with the shared motion classes', () => {
    const html = renderToStaticMarkup(
      <ButtonLink href="/docs" showArrow>
        Docs
      </ButtonLink>
    )

    expect(html).toContain('Docs')
    expect(html).toContain('<svg')
    expect(html).toContain('M5 12h14')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('motion-safe:group-hover:translate-x-0.5')
    expect(html).toContain('motion-reduce:transition-none')
    expect(html.indexOf('Docs')).toBeLessThan(html.indexOf('<svg'))
    expect(anchorAttribute(html, 'target')).toBeNull()
  })

  it('opens a new tab with safe rel tokens and an arrow-up-right', () => {
    const html = renderToStaticMarkup(
      <ButtonLink {...links.external} href="https://example.com">
        External
      </ButtonLink>
    )

    expect(anchorAttribute(html, 'target')).toBe('_blank')
    expect(anchorAttribute(html, 'rel')).toBe('noreferrer noopener')
    expect(html).toContain('M7 17 17 7')
    expect(html).not.toContain('M5 12h14')
  })

  it('keeps supplied rel tokens without duplicating the safety tokens', () => {
    const html = renderToStaticMarkup(
      <ButtonLink href="https://example.com" newTab rel="me  noopener external" target="_self">
        Profile
      </ButtonLink>
    )

    expect(anchorAttribute(html, 'target')).toBe('_blank')
    expect(anchorAttribute(html, 'rel')).toBe('noreferrer noopener me external')
  })

  it('passes rel and target through unchanged without newTab', () => {
    const html = renderToStaticMarkup(
      <ButtonLink href="/feed" rel="alternate" target="_self">
        Feed
      </ButtonLink>
    )

    expect(anchorAttribute(html, 'rel')).toBe('alternate')
    expect(anchorAttribute(html, 'target')).toBe('_self')
  })

  it('applies newTab and showArrow to an asChild element', () => {
    const html = renderToStaticMarkup(
      <ButtonLink asChild className="from-link" newTab rel="sponsored" showArrow>
        <a className="from-child" href="https://example.com" rel="author">
          Partner
        </a>
      </ButtonLink>
    )

    expect(html.startsWith('<a ')).toBe(true)
    expect(anchorAttribute(html, 'target')).toBe('_blank')
    expect(anchorAttribute(html, 'rel')).toBe('noreferrer noopener author sponsored')
    expect(anchorAttribute(html, 'class')).toContain('from-link')
    expect(anchorAttribute(html, 'class')).toContain('from-child')
    expect(html).toContain('data-slot="button-link"')
    expect(html).toContain('M7 17 17 7')
    expect(html.indexOf('Partner')).toBeLessThan(html.indexOf('<svg'))
    expect(html).not.toMatch(/newTab|showArrow/i)
  })
})
