import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import { HorizontalScroll, HoverPreview, ImageMosaic, ScrollScene, ScrollShrink } from './scenes.js'

test('server renders the reading order and scroll controls before enhancement', () => {
  const html = renderToStaticMarkup(
    <ScrollScene sticky duration="200vh">
      <ScrollShrink to={0.6}>Title</ScrollShrink>
    </ScrollScene>
  )
  expect(html).toContain('data-duration="200vh"')
  expect(html).toContain('data-sticky=""')
  expect(html).toContain('data-to="0.6"')
  expect(
    renderToStaticMarkup(
      <HorizontalScroll snap>
        <p>A</p>
        <p>B</p>
      </HorizontalScroll>
    )
  ).toContain('<p>A</p><p>B</p>')
})

test('decorative previews and looping copies do not duplicate accessible content', () => {
  const html = renderToStaticMarkup(
    <HoverPreview preview="Cover">
      <a href="/work">Work</a>
    </HoverPreview>
  )
  expect(html).toContain('aria-hidden="true"')
  const tiles = renderToStaticMarkup(<ImageMosaic images={[{ src: '/a.jpg', alt: 'Lake' }]} />)
  expect(tiles.match(/alt="Lake"/gu)).toHaveLength(1)
  expect(tiles).toContain('alt=""')
})
