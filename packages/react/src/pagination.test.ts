// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, expect, test } from 'vitest'

import { Pagination } from './components.js'

const render = (element: ReturnType<typeof createElement>): HTMLElement => {
  document.body.innerHTML = renderToStaticMarkup(element)

  const nav = document.querySelector('nav')

  if (!nav) throw new Error('Expected a navigation landmark')

  return nav
}

afterEach(() => {
  document.body.replaceChildren()
})

test('keeps the slot contract when data props are absent', () => {
  const nav = render(createElement(Pagination, null, createElement('a', { href: '/2' }, '2')))

  expect(nav.getAttribute('aria-label')).toBe('Pagination')
  expect(nav.className).toBe('ui-pagination')
  expect(nav.hasAttribute('data-ui-pagination-mode')).toBe(false)
  expect(nav.innerHTML).toBe('<a href="/2">2</a>')
})

test('renders a data-driven list with current page, ellipses, and step relations', () => {
  const nav = render(createElement(Pagination, { current: 5, href: (page: number) => `/blog/${page}/`, total: 10 }))

  expect(nav.dataset.uiPaginationMode).toBe('data')
  expect(nav.querySelector('ul')?.getAttribute('role')).toBe('list')

  const current = nav.querySelector('[aria-current="page"]')

  expect(current?.tagName).toBe('A')
  expect(current?.getAttribute('href')).toBe('/blog/5/')
  expect(current?.getAttribute('aria-label')).toBe('Page 5')
  expect(
    [...nav.querySelectorAll('a.ui-pagination__link:not(.ui-pagination__step)')].map(link => link.textContent)
  ).toEqual(['1', '4', '5', '6', '10'])
  expect(nav.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(2)
  expect(nav.querySelector('a[rel="prev"]')?.getAttribute('href')).toBe('/blog/4/')
  expect(nav.querySelector('a[rel="next"]')?.getAttribute('href')).toBe('/blog/6/')
})

test('renders disabled non-link steps at both ends', () => {
  const first = render(createElement(Pagination, { current: 1, href: (page: number) => `?page=${page}`, total: 1 }))

  expect(first.querySelectorAll('a[rel]')).toHaveLength(0)

  const steps = [...first.querySelectorAll('span.ui-pagination__step')]

  expect(steps.map(step => [step.getAttribute('aria-disabled'), step.textContent])).toEqual([
    ['true', 'Previous'],
    ['true', 'Next']
  ])
})

test('localizes labels and lets an explicit aria-label win', () => {
  const nav = render(
    createElement(Pagination, {
      current: 2,
      href: (page: number) => `?p=${page}`,
      labels: {
        navigation: 'Results navigation',
        next: 'Forward',
        page: (page: number) => `Go to page ${page}`,
        previous: 'Back'
      },
      total: 3
    })
  )

  expect(nav.getAttribute('aria-label')).toBe('Results navigation')
  expect(nav.querySelector('[rel="prev"]')?.textContent).toBe('Back')
  expect(nav.querySelector('[rel="next"]')?.textContent).toBe('Forward')
  expect(nav.querySelector('[aria-current="page"]')?.getAttribute('aria-label')).toBe('Go to page 2')

  const labelled = render(
    createElement(Pagination, {
      'aria-label': 'Results pages',
      current: 1,
      href: (page: number) => `?p=${page}`,
      total: 2
    })
  )

  expect(labelled.getAttribute('aria-label')).toBe('Results pages')
})

test('drops unsafe destinations instead of rendering executable links', () => {
  const nav = render(createElement(Pagination, { current: 2, href: () => 'javascript:alert(1)', total: 3 }))

  expect(nav.querySelectorAll('a')).toHaveLength(0)
  expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe('Page 22')
  expect(nav.querySelector('[aria-current="page"] .ui-sr-only')?.textContent).toBe('Page 2')
  expect(nav.querySelectorAll('[aria-disabled="true"]')).toHaveLength(4)
})

test('keeps slot mode when untyped callers pass only part of the data props', () => {
  const partial: Record<string, unknown> = { children: createElement('a', { href: '?page=2' }, '2'), current: 2 }
  const nav = render(createElement(Pagination, partial))

  expect(nav.querySelector('.ui-pagination__list')).toBeNull()
  expect(nav.querySelector('a')?.textContent).toBe('2')
})
