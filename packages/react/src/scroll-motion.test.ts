// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { expect, test } from 'vitest'

import { Parallax, ViewProgress } from './scroll-motion.js'

const render = (markup: string): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = markup

  // React's server renderer emits `<link rel="preload">` hints for images ahead of the markup.
  const root = Array.from(host.children).find(child => !child.matches('link[rel="preload"]'))

  if (!(root instanceof HTMLElement)) throw new Error('Expected a rendered root')

  return root
}

test('Parallax writes clamped offsets and keeps children unwrapped', () => {
  const root = render(
    renderToStaticMarkup(
      createElement(
        Parallax,
        { className: 'cover', clip: true, from: -400, style: { color: 'red' }, to: 3, zoom: 1.08 },
        createElement('img', { alt: 'Cover', src: '/cover.webp' })
      )
    )
  )

  expect(root.className).toBe('ui-parallax ui-parallax--clip cover')
  expect(root.style.getPropertyValue('--ui-parallax-from')).toBe('-50%')
  expect(root.style.getPropertyValue('--ui-parallax-to')).toBe('3%')
  expect(root.style.getPropertyValue('--ui-parallax-zoom')).toBe('1.08')
  expect(root.style.color).toBe('red')
  expect(root.firstElementChild?.tagName).toBe('IMG')
})

test('Parallax uses symmetric defaults without clipping', () => {
  const root = render(renderToStaticMarkup(createElement(Parallax, null, createElement('p', null, 'Copy'))))

  expect(root.className).toBe('ui-parallax')
  expect(root.style.getPropertyValue('--ui-parallax-from')).toBe('-6%')
  expect(root.style.getPropertyValue('--ui-parallax-to')).toBe('6%')
  expect(root.style.getPropertyValue('--ui-parallax-zoom')).toBe('')
})

test('ViewProgress maps the range to a modifier and falls back to cover', () => {
  const entry = render(
    renderToStaticMarkup(createElement(ViewProgress, { className: 'sheet', range: 'entry' }, 'Band'))
  )

  expect(entry.className).toBe('ui-view-progress ui-view-progress--entry sheet')
  expect(entry.textContent).toBe('Band')

  const fallback = render(renderToStaticMarkup(createElement(ViewProgress)))

  expect(fallback.className).toBe('ui-view-progress ui-view-progress--cover')
})
