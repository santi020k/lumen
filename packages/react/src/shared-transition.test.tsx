import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { Card, CardTitle } from './card.js'
import { Avatar, Image } from './components.js'
import { MediaThumbnail } from './media-selection.js'

describe('shared-element transition names', () => {
  it('writes the name and the shared class into the inline style', () => {
    expect(renderToStaticMarkup(createElement(Card, { transitionName: 'post/7' }, 'Post'))).toContain(
      'style="view-transition-class:ui-shared;view-transition-name:post-7"'
    )
    expect(renderToStaticMarkup(createElement(CardTitle, { as: 'h2', transitionName: 'title-7' }, 'Title'))).toBe(
      '<h2 class="ui-card__title" data-slot="card-title" style="view-transition-class:ui-shared;view-transition-name:title-7">Title</h2>'
    )
    expect(renderToStaticMarkup(createElement(Image, { alt: '', src: '/a.png', transitionName: 'cover' }))).toContain(
      'view-transition-name:cover'
    )
    expect(renderToStaticMarkup(createElement(Avatar, { alt: 'Ada', transitionName: '42' }))).toContain(
      'view-transition-name:ui-42'
    )
    expect(
      renderToStaticMarkup(createElement(MediaThumbnail, { label: 'Photo', transitionName: 'photo-1' }, 'img'))
    ).toContain('view-transition-name:photo-1')
  })

  it('keeps the element style and ignores unusable names', () => {
    expect(
      renderToStaticMarkup(
        createElement(Card, { style: { color: 'red', viewTransitionName: 'mine' }, transitionName: 'hero' }, 'Hero')
      )
    ).toContain('style="view-transition-class:ui-shared;view-transition-name:mine;color:red"')
    expect(renderToStaticMarkup(createElement(Card, { transitionName: 'none' }, 'Plain'))).not.toContain('style=')
    expect(renderToStaticMarkup(createElement(Card, null, 'Plain'))).not.toContain('style=')
  })
})
