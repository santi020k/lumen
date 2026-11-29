// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import {
  defineLumenTestimonial,
  defineLumenTestimonialGroup,
  LumenTestimonialElement,
  LumenTestimonialGroupElement
} from './testimonial.js'

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

const flush = async (): Promise<void> => {
  await Promise.resolve()
}

beforeAll(() => {
  defineLumenTestimonial()
  defineLumenTestimonialGroup()
})

const simulateLoading = (): void => {
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
}

afterEach(() => {
  vi.restoreAllMocks()

  document.body.replaceChildren()
})

test('testimonial moves light-DOM content into the quote and names the figure by its caption', () => {
  const root = document.createElement('lumen-testimonial')

  root.setAttribute('author', 'Alex Rivera')
  root.setAttribute('author-role', 'Product lead')
  root.setAttribute('context', 'Example Co')
  root.setAttribute('cite', 'https://example.com/reviews/1')
  root.setAttribute('quote-lang', 'es')
  root.innerHTML = '<p>Clear and <em>thorough</em>.</p>'
  document.body.append(root)

  expect(root).toBeInstanceOf(LumenTestimonialElement)
  expect(root.classList.contains('ui-testimonial')).toBe(true)
  expect(root.getAttribute('role')).toBe('figure')

  const blockquote = required(root.querySelector('blockquote'))
  const caption = required(root.querySelector<HTMLElement>('.ui-testimonial__caption'))

  expect(blockquote.innerHTML).toBe('<p>Clear and <em>thorough</em>.</p>')
  expect(blockquote.getAttribute('cite')).toBe('https://example.com/reviews/1')
  expect(blockquote.lang).toBe('es')
  expect(root.getAttribute('aria-labelledby')).toBe(caption.id)
  expect(caption.querySelector('.ui-testimonial__author')?.textContent).toBe('Alex Rivera')
  expect(caption.querySelector('.ui-testimonial__role')?.textContent).toBe('Product lead')
  expect(caption.querySelector('.ui-testimonial__context')?.textContent).toBe('Example Co')
  expect(required(root.querySelector('.ui-testimonial__mark')).getAttribute('aria-hidden')).toBe('true')
  expect(root.querySelectorAll('blockquote')).toHaveLength(1)
})

test('testimonial quote attribute is text, unsafe citations drop, and updates keep one structure', () => {
  const root = document.createElement('lumen-testimonial')

  root.setAttribute('author', 'Sam Lee')
  root.setAttribute('quote', '<img src=x onerror=alert(1)>')
  root.setAttribute('cite', 'javascript:alert(1)')
  root.setAttribute('initials', 'SL')
  document.body.append(root)

  const blockquote = required(root.querySelector('blockquote'))

  expect(blockquote.textContent).toBe('<img src=x onerror=alert(1)>')
  expect(blockquote.querySelector('img')).toBeNull()
  expect(blockquote.hasAttribute('cite')).toBe(false)

  const avatar = required(root.querySelector('.ui-avatar'))

  expect(avatar.getAttribute('aria-hidden')).toBe('true')
  expect(avatar.textContent).toBe('SL')

  root.setAttribute('avatar-src', '/avatars/sam.png')
  root.setAttribute('featured', '')

  expect(required(root.querySelector('.ui-avatar img')).getAttribute('alt')).toBe('')
  expect(root.dataset.featured).toBe('true')
  expect(root.querySelectorAll('.ui-testimonial__caption')).toHaveLength(1)

  root.setAttribute('featured', 'false')

  expect(root.dataset.featured).toBeUndefined()

  root.remove()
  document.body.append(root)

  expect(root.querySelectorAll('blockquote')).toHaveLength(1)
})

test('group normalizes layout, labels a region only when named, and tracks child count', async () => {
  const group = document.createElement('lumen-testimonial-group')

  group.setAttribute('layout', 'masonry')
  group.append(document.createElement('lumen-testimonial'), document.createElement('lumen-testimonial'))
  document.body.append(group)

  expect(group).toBeInstanceOf(LumenTestimonialGroupElement)
  expect(group.classList.contains('ui-testimonial-group')).toBe(true)
  expect(group.dataset.layout).toBe('spotlight')
  expect(group.hasAttribute('role')).toBe(false)
  expect(group.style.getPropertyValue('--ui-testimonial-count')).toBe('2')
  expect(group.style.getPropertyValue('--ui-testimonial-rows')).toBe('1')

  group.append(document.createElement('lumen-testimonial'))
  await flush()

  expect(group.style.getPropertyValue('--ui-testimonial-count')).toBe('3')
  expect(group.style.getPropertyValue('--ui-testimonial-rows')).toBe('2')

  group.setAttribute('label', 'Customer stories')
  group.setAttribute('layout', 'grid')

  expect(group.getAttribute('role')).toBe('region')
  expect(group.getAttribute('aria-label')).toBe('Customer stories')
  expect(group.dataset.layout).toBe('grid')

  group.removeAttribute('label')

  expect(group.hasAttribute('role')).toBe(false)
  expect(group.hasAttribute('aria-label')).toBe(false)
})

test('testimonial waits for parsing to finish before capturing streamed children', () => {
  simulateLoading()

  const root = document.createElement('lumen-testimonial')

  root.setAttribute('author', 'Alex Rivera')
  document.body.append(root)

  expect(root.querySelector('blockquote')).toBeNull()

  root.innerHTML = '<p>Arrived late.</p>'

  vi.restoreAllMocks()

  document.dispatchEvent(new Event('DOMContentLoaded'))

  expect(required(root.querySelector('blockquote')).innerHTML).toBe('<p>Arrived late.</p>')
  expect(root.children).toHaveLength(3)
})

test('testimonial disconnected while loading does not render on DOMContentLoaded', () => {
  simulateLoading()

  const root = document.createElement('lumen-testimonial')

  document.body.append(root)

  root.remove()

  root.innerHTML = '<p>Detached.</p>'

  document.dispatchEvent(new Event('DOMContentLoaded'))

  expect(root.querySelector('blockquote')).toBeNull()
})

test('testimonial moves children appended after upgrade into the quote', async () => {
  const root = document.createElement('lumen-testimonial')

  root.setAttribute('author', 'Alex Rivera')
  root.innerHTML = '<p>First.</p>'
  document.body.append(root)

  const late = document.createElement('p')

  late.textContent = 'Second.'

  root.append(late)

  await flush()

  const blockquote = required(root.querySelector('blockquote'))

  expect(late.parentNode).toBe(blockquote)
  expect(blockquote.textContent).toBe('First.Second.')
  expect(root.children).toHaveLength(3)

  root.setAttribute('author', 'Sam Lee')

  expect(blockquote.textContent).toBe('First.Second.')

  root.remove()

  const detached = document.createElement('p')

  root.append(detached)

  await flush()

  expect(detached.parentNode).toBe(root)
})
