import { loadLumenIcon } from '@santi020k/lumen-core/icon-loader'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { prerender } from 'react-dom/static'

import { describe, expect, test as it } from 'vitest'

import { Icon as NamedIcon } from './components.js'
import { Icon, Search } from './icons.js'

describe('static React icons', () => {
  it('renders the same SVG and decorative semantics as the named API', async () => {
    await loadLumenIcon('search')

    expect(renderToStaticMarkup(createElement(Icon, { icon: Search, size: 'sm' }))).toBe(
      renderToStaticMarkup(createElement(NamedIcon, { name: 'search', size: 'sm' }))
    )
  })

  it('server-renders a named icon once it has loaded, and its children before', async () => {
    const render = () => renderToStaticMarkup(createElement(NamedIcon, { name: 'arrow-right' }, '*'))

    expect(render()).toBe('<span aria-hidden="true" class="ui-icon">*</span>')

    await loadLumenIcon('arrow-right')

    expect(render()).toContain('<svg aria-hidden="true" class="ui-icon__svg lucide-arrow-right"')
  })

  it('waits for named icons when the server streams', async () => {
    const { prelude } = await prerender(createElement(NamedIcon, { name: 'arrow-left' }, '*'))
    const markup = await new Response(prelude).text()

    expect(markup).toContain('class="ui-icon__svg lucide-arrow-left"')
    expect(markup).not.toContain('*')
  })

  it('finishes streaming with the children when the icon is unknown', async () => {
    const { prelude } = await prerender(createElement(NamedIcon, { name: 'missing-icon' }, 'No artwork'))
    const markup = await new Response(prelude).text()

    expect(markup).toContain('No artwork')
    expect(markup).not.toContain('<svg')
  })

  it('preserves labels, custom attributes, classes, and nested SVG data', () => {
    const markup = renderToStaticMarkup(
      createElement(Icon, {
        className: 'consumer-icon',
        icon: {
          name: 'nested',
          node: [['g', {}, [['path', { 'fill-rule': 'evenodd', d: 'M0 0h4v4H0z' }]]]],
          size: 24,
          style: 'fill'
        },
        label: 'Search records',
        title: 'Search'
      })
    )

    expect(markup).toContain('aria-label="Search records"')
    expect(markup).toContain('role="img"')
    expect(markup).toContain('ui-icon consumer-icon')
    expect(markup).toContain('fill-rule="evenodd"')
    expect(markup).toContain('fill="currentColor"')
    expect(markup).toContain('title="Search"')
  })

  it('supports custom children without a registry and explicit decorative labels', () => {
    const markup = renderToStaticMarkup(
      createElement(
        Icon,
        {
          decorative: true,
          label: 'Not announced'
        },
        createElement('svg', { viewBox: '0 0 10 10' })
      )
    )
    expect(markup).toContain('aria-hidden="true"')
    expect(markup).not.toContain('aria-label')
    expect(markup).toContain('viewBox="0 0 10 10"')
  })
})
