// @vitest-environment jsdom

import { afterEach, expect, test } from 'vitest'

import { defineLumenElements } from './define.js'

interface BreadcrumbHost extends HTMLElement {
  items: readonly { label: string; href?: string; current?: boolean }[] | undefined
}

const isBreadcrumbHost = (element: Element): element is BreadcrumbHost => 'items' in element

const connect = (configure?: (element: HTMLElement) => void): BreadcrumbHost => {
  defineLumenElements()

  const element = document.createElement('lumen-breadcrumb')

  configure?.(element)

  document.body.append(element)

  if (!isBreadcrumbHost(element)) throw new Error('Breadcrumb element is not upgraded')

  return element
}

afterEach(() => {
  document.body.replaceChildren()
})

test('renders JSON items as a navigation landmark with one unlinked current page', () => {
  const element = connect(host => {
    host.setAttribute(
      'items',
      JSON.stringify([
        { label: 'Home', href: '/' },
        { label: 'Workspace' },
        { label: '<b>Billing</b>', href: '/billing' }
      ])
    )
  })

  expect(element.getAttribute('role')).toBe('navigation')
  expect(element.getAttribute('aria-label')).toBe('Breadcrumb')
  expect(element.querySelectorAll('ol > li')).toHaveLength(3)
  expect(element.querySelector('a')?.getAttribute('href')).toBe('/')
  expect(element.querySelector('li:nth-child(2) > span')?.textContent).toBe('Workspace')

  const current = element.querySelectorAll('[aria-current="page"]')

  expect(current).toHaveLength(1)
  expect(current[0]?.tagName).toBe('SPAN')
  expect(current[0]?.textContent).toBe('<b>Billing</b>')
  expect(element.querySelector('b')).toBeNull()
})

test('the items property honors an explicit current item and re-renders on change', () => {
  const element = connect()

  element.items = [
    { label: 'Home', href: '/' },
    { label: 'Reports', href: '/reports', current: true },
    { label: 'Filtered', href: '/reports?q=1' }
  ]

  expect(element.querySelector('[aria-current="page"]')?.textContent).toBe('Reports')
  expect(element.querySelector('li:last-child a')?.getAttribute('href')).toBe('/reports?q=1')

  element.items = [{ label: 'Only' }]

  expect(element.querySelectorAll('li')).toHaveLength(1)
  expect(element.querySelector('[aria-current="page"]')?.textContent).toBe('Only')
})

test('keeps authored children without items and ignores malformed item JSON', () => {
  const element = connect(host => {
    host.innerHTML = '<nav aria-label="Trail"><ol><li><a href="/">Home</a></li></ol></nav>'
  })

  expect(element.hasAttribute('role')).toBe(false)
  expect(element.querySelector('nav')?.getAttribute('aria-label')).toBe('Trail')

  for (const malformed of ['not json', '{"label":"Home"}', '[{"href":"/"}]', '[{"label":"Home","current":"yes"}]']) {
    element.setAttribute('items', malformed)

    expect(element.querySelector('nav')).not.toBeNull()
  }

  expect(element.getAttribute('role')).toBeNull()
})

test('restores authored children when items are cleared and renders nothing for an empty trail', () => {
  const element = connect(host => {
    host.innerHTML = '<nav aria-label="Trail"><ol><li><a href="/">Home</a></li></ol></nav>'
  })
  const authored = element.querySelector('nav')

  element.items = [{ label: 'Home', href: '/' }, { label: 'Reports' }]

  expect(element.querySelector('nav')).toBeNull()
  expect(element.getAttribute('role')).toBe('navigation')

  element.items = []

  expect(element.childNodes).toHaveLength(0)
  expect(element.querySelector('ol')).toBeNull()

  element.items = undefined

  expect(element.querySelector('nav')).toBe(authored)
  expect(element.hasAttribute('role')).toBe(false)

  element.setAttribute('items', '[]')

  expect(element.querySelector('ol')).toBeNull()

  element.removeAttribute('items')

  expect(element.querySelector('nav')).toBe(authored)
})
