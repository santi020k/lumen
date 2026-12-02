import { type LumenButtonLinkVariant, lumenButtonLinkVariants } from '@santi020k/lumen-core'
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
    expect(render(variant)).toContain(`ui-button ui-button--${variant}`)
  })

  it('keeps unstyled links free of button styling', () => {
    const html = render('unstyled')

    expect(html).toContain('ui-button-link--unstyled')
    expect(html).not.toContain('ui-button ')
  })

  it.each(['outline', 'destructive', 'link', 'Primary', ''])('renders unknown %j with the primary style', value => {
    const html = render(invalidVariant(value))

    expect(html).toContain('ui-button ui-button--primary')
    expect(html).not.toContain(`ui-button--${value} `)
  })
})
