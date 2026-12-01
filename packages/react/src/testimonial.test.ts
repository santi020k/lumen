// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Testimonial, TestimonialGroup } from './testimonial.js'

const roots: Root[] = []

const render = (element: ReturnType<typeof createElement>): HTMLDivElement => {
  const container = document.createElement('div')

  document.body.append(container)

  const root = createRoot(container)

  roots.push(root)

  act(() => {
    root.render(element)
  })

  return container
}

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  for (const root of roots.splice(0))
    act(() => {
      root.unmount()
    })

  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

test('testimonial renders a figure with quote, caption identity, and a decorative mark', () => {
  const container = render(
    createElement(
      Testimonial,
      {
        author: 'Alex Rivera',
        authorRole: 'Product lead',
        cite: 'https://example.com/reviews/1',
        context: 'Worked together at Example Co',
        lang: 'es'
      },
      createElement('p', null, 'Clear, calm, and thorough.')
    )
  )
  const figure = required(container.querySelector('figure'))
  const blockquote = required(figure.querySelector('blockquote'))

  expect(figure.className).toBe('ui-testimonial')
  expect(figure.hasAttribute('role')).toBe(false)
  expect(figure.dataset.featured).toBeUndefined()
  expect(blockquote.getAttribute('cite')).toBe('https://example.com/reviews/1')
  expect(blockquote.lang).toBe('es')
  expect(blockquote.textContent).toBe('Clear, calm, and thorough.')
  expect(required(figure.querySelector('.ui-testimonial__mark')).getAttribute('aria-hidden')).toBe('true')

  const caption = required(figure.querySelector('figcaption'))

  expect(caption.querySelector('.ui-testimonial__author')?.textContent).toBe('Alex Rivera')
  expect(caption.querySelector('.ui-testimonial__role')?.textContent).toBe('Product lead')
  expect(caption.querySelector('.ui-testimonial__context')?.textContent).toBe('Worked together at Example Co')
  expect(caption.querySelector('.ui-avatar')).toBeNull()
})

test('testimonial forwards an ARIA role as an attribute and keeps it out of the caption', () => {
  const container = render(
    createElement(
      Testimonial,
      {
        author: 'Alex Rivera',
        authorRole: 'Product lead',
        role: 'group'
      },
      'Quote'
    )
  )
  const figure = required(container.querySelector('figure'))

  expect(figure.getAttribute('role')).toBe('group')
  expect(figure.querySelectorAll('.ui-testimonial__role')).toHaveLength(1)
  expect(figure.querySelector('.ui-testimonial__role')?.textContent).toBe('Product lead')
  expect(figure.querySelector('figcaption')?.textContent).not.toContain('group')

  const untitled = render(createElement(Testimonial, { author: 'Sam Lee', role: 'note' }, 'Quote'))
  const untitledFigure = required(untitled.querySelector('figure'))

  expect(untitledFigure.getAttribute('role')).toBe('note')
  expect(untitledFigure.querySelector('.ui-testimonial__role')).toBeNull()
})

test('group items render authorRole in each caption', () => {
  const container = render(
    createElement(TestimonialGroup, {
      items: [{ author: 'Alex Rivera', authorRole: 'Product lead', quote: 'First' }]
    })
  )

  expect(container.querySelector('.ui-testimonial__role')?.textContent).toBe('Product lead')
  expect(container.querySelector('figure')?.hasAttribute('role')).toBe(false)
})

test('testimonial drops unsafe citations and keeps avatars decorative', () => {
  const container = render(
    createElement(
      'div',
      null,
      createElement(
        Testimonial,
        { author: 'Sam Lee', cite: 'javascript:alert(1)', featured: true, initials: 'SL' },
        'Quote'
      ),
      createElement(Testimonial, { author: 'Jo Park', avatarSrc: '/avatars/jo.png' }, 'Quote')
    )
  )
  const initialsFigure = required(container.querySelector<HTMLElement>('figure:first-child'))
  const initialsAvatar = required(initialsFigure.querySelector('.ui-avatar'))
  const image = required(container.querySelector('figure:last-child .ui-avatar img'))

  expect(initialsFigure.querySelector('blockquote')?.hasAttribute('cite')).toBe(false)
  expect(initialsFigure.dataset.featured).toBe('true')
  expect(initialsAvatar.getAttribute('aria-hidden')).toBe('true')
  expect(initialsAvatar.textContent).toBe('SL')
  expect(image.getAttribute('alt')).toBe('')
  expect(required(image.closest('.ui-avatar')).getAttribute('aria-hidden')).toBe('true')
})

test('group renders items, features the first in spotlight, and exposes count variables', () => {
  const container = render(
    createElement(TestimonialGroup, {
      items: [
        { author: 'Alex Rivera', quote: 'First' },
        { author: 'Sam Lee', quote: 'Second' },
        { author: 'Jo Park', quote: 'Third' }
      ]
    })
  )
  const group = required(container.querySelector<HTMLElement>('.ui-testimonial-group'))
  const figures = [...group.querySelectorAll('figure')]

  expect(group.dataset.layout).toBe('spotlight')
  expect(group.hasAttribute('role')).toBe(false)
  expect(group.hasAttribute('aria-label')).toBe(false)
  expect(group.style.getPropertyValue('--ui-testimonial-count')).toBe('3')
  expect(group.style.getPropertyValue('--ui-testimonial-rows')).toBe('2')
  expect(figures.map(figure => figure.dataset.featured ?? 'none')).toEqual(['true', 'none', 'none'])
  expect(figures[0]?.querySelector('blockquote p')?.textContent).toBe('First')
})

test('group becomes a named region only with a label and supports the grid layout', () => {
  const container = render(
    createElement(
      TestimonialGroup,
      {
        label: ' Customer stories '
      },
      createElement(Testimonial, { author: 'Alex Rivera' }, 'One')
    )
  )
  const group = required(container.querySelector<HTMLElement>('.ui-testimonial-group'))

  expect(group.getAttribute('role')).toBe('region')
  expect(group.getAttribute('aria-label')).toBe('Customer stories')
  expect(group.dataset.layout).toBe('spotlight')
  expect(group.style.getPropertyValue('--ui-testimonial-count')).toBe('')

  const grid = render(createElement(TestimonialGroup, { label: '   ', layout: 'grid' }))
  const gridGroup = required(grid.querySelector<HTMLElement>('.ui-testimonial-group'))

  expect(gridGroup.dataset.layout).toBe('grid')
  expect(gridGroup.hasAttribute('role')).toBe(false)
})
