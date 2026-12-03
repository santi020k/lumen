import { isValidElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test as it } from 'vitest'

import { Sheet, type SheetProps } from './components.js'

/** Simulates untyped JavaScript or MDX callers that bypass the TypeScript contract. */
const renderUntypedSide = (side: unknown): string => {
  const element: unknown = Reflect.apply(Sheet, undefined, [{ 'aria-label': 'Navigation', children: 'Links', side }])

  if (!isValidElement<unknown>(element)) throw new Error('Expected Sheet to return a React element.')

  return renderToStaticMarkup(element)
}

const render = (props: SheetProps = {}): string =>
  renderToStaticMarkup(
    <Sheet aria-label="Navigation" {...props}>
      Links
    </Sheet>
  )

describe('Sheet side', () => {
  it('docks to the inline end by default', () => {
    const html = render()

    expect(html).toMatch(/^<dialog [^>]*class="ui-sheet"/u)
    expect(html).not.toContain('ui-sheet--start')
  })

  it('keeps an explicit end side on the default classes', () => {
    expect(render({ side: 'end' })).toMatch(/^<dialog [^>]*class="ui-sheet"/u)
  })

  it('docks a start sheet to the inline start without leaking the prop to the DOM', () => {
    const html = render({ side: 'start' })

    expect(html).toMatch(/^<dialog [^>]*class="ui-sheet ui-sheet--start"/u)
    expect(html).toContain('data-ui-sheet')
    expect(html).not.toContain('side=')
  })

  it('combines the start side with glass and consumer classes', () => {
    const html = render({ className: 'app-nav', glass: 'strong', side: 'start' })

    expect(html).toContain('class="ui-sheet ui-sheet--start ui-sheet--glass ui-glass-strong app-nav"')
    expect(html).toContain('data-surface="glass"')
  })

  it.each(['left', 'START', ''])('renders unknown side %j at the inline end', value => {
    expect(renderUntypedSide(value)).not.toContain('ui-sheet--start')
  })
})
