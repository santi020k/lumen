// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { expect, test } from 'vitest'

import { TextRoll } from './text-roll.js'

const render = (markup: string): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = markup

  const root = host.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('Expected a rendered TextRoll')

  return root
}

test('line mode renders the label once with the stagger variable', () => {
  const root = render(renderToStaticMarkup(createElement(TextRoll, { className: 'extra', text: 'Contact us' })))

  expect(root.className).toBe('ui-text-roll extra')
  expect(root.dataset.mode).toBe('line')
  expect(root.style.getPropertyValue('--ui-text-roll-stagger')).toBe('18ms')
  expect(root.querySelector('.ui-text-roll__line')?.textContent).toBe('Contact us')
  expect(root.textContent).toBe('Contact us')
})

test('chars mode exposes one readable copy and hides indexed glyphs', () => {
  const root = render(renderToStaticMarkup(createElement(TextRoll, { mode: 'chars', stagger: 999, text: 'Say hi' })))

  expect(root.dataset.mode).toBe('chars')
  expect(root.style.getPropertyValue('--ui-text-roll-stagger')).toBe('60ms')
  expect(root.querySelector('.ui-sr-only')?.textContent).toBe('Say hi')

  const glyphs = root.querySelector('.ui-text-roll__glyphs')

  expect(glyphs?.getAttribute('aria-hidden')).toBe('true')
  expect(glyphs?.querySelectorAll('.ui-text-roll__word')).toHaveLength(2)
  expect(glyphs?.textContent).toBe('Say hi')

  const indexes = Array.from(root.querySelectorAll<HTMLElement>('.ui-text-roll__glyph'), glyph =>
    glyph.style.getPropertyValue('--ui-text-roll-index')
  )

  expect(indexes).toEqual(['0', '1', '2', '3', '4'])
})

test('markup in the label stays text', () => {
  const root = render(
    renderToStaticMarkup(createElement(TextRoll, { mode: 'chars', text: '<img src=x onerror=alert(1)>' }))
  )

  expect(root.querySelector('img')).toBeNull()
})

test('without text, children roll as one line even when chars mode is requested', () => {
  const root = render(
    renderToStaticMarkup(
      createElement(TextRoll, { mode: 'chars' }, 'Read ', createElement('strong', { key: 'more' }, 'more'))
    )
  )

  expect(root.dataset.mode).toBe('line')
  expect(root.querySelector('.ui-text-roll__line')?.innerHTML).toBe('Read <strong>more</strong>')
  expect(root.querySelector('.ui-sr-only')).toBeNull()
})
