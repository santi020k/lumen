// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { TagGroup } from './components.js'
import { DataTable, type DataTableSort } from './data-table.js'

const columns = [{ key: 'name', sortable: true }]
const rows = [
  { id: 'b', name: 'Beta' },
  { id: 'a', name: 'Alpha' }
]
const ascending: DataTableSort = { direction: 'ascending', key: 'name' }
const preference = Object.assign(new EventTarget(), { matches: false })
const cancel = vi.fn()
const animate = vi.fn((_frames: Keyframe[]) => ({ cancel, finished: new Promise<void>(() => undefined) }))

let root: Root
let container: HTMLDivElement
let offset: number

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  preference.matches = false
  vi.stubGlobal('matchMedia', () => preference)
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
  animate.mockClear()
  cancel.mockClear()
  offset = 0
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const index = this.parentElement ? [...this.parentElement.children].indexOf(this) : 0

    return new DOMRect(0, offset + index * 32, 100, 32)
  })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const render = (content: ReactNode) => {
  act(() => {
    root.render(content)
  })
}
const element = (selector: string) => {
  const item = container.querySelector<HTMLElement>(selector)

  if (!item) throw new Error(`Missing ${selector}`)

  return item
}

test('client sorting moves retained rows and their expanded details from the current scroll position', () => {
  render(<DataTable columns={columns} defaultExpandedRowIds={['b']} renderDetails={() => 'Details'} rows={rows} />)

  const alpha = element('[data-value="a"]')
  const details = element('[data-ui-datatable-detail]')
  const button = element('thead button')

  expect(animate).not.toHaveBeenCalled()
  offset = -200
  button.focus()
  act(() => {
    button.click()
  })

  expect(element('tbody tr')).toBe(alpha)
  expect(element('tbody tr:last-child')).toBe(details)
  expect(document.activeElement).toBe(button)
  expect(animate).toHaveBeenCalledTimes(3)
  expect(animate.mock.contexts[0]).toBe(alpha)
  expect(animate.mock.calls[0]?.[0]).toEqual([{ translate: '0px 64px' }, { translate: '0px 0px' }])
  expect(container.querySelector('[data-ui-motion-ghost]')).toBeNull()
})

test('waits for controlled sort criteria and skips manual or unrelated row changes', () => {
  const onSortChange = vi.fn()

  render(<DataTable columns={columns} onSortChange={onSortChange} rows={rows} sort={null} />)
  act(() => {
    element('thead button').click()
  })
  expect(onSortChange).toHaveBeenCalledExactlyOnceWith(ascending)
  expect(animate).not.toHaveBeenCalled()

  render(<DataTable columns={columns} rows={rows} sort={ascending} />)
  expect(animate).toHaveBeenCalledTimes(2)
  render(<DataTable columns={columns} rows={rows.slice(1)} sort={{ ...ascending }} />)
  expect(cancel).toHaveBeenCalledTimes(2)
  render(<DataTable columns={columns} rows={rows} sort={null} sortMode="manual" />)
  render(<DataTable columns={columns} rows={[...rows].reverse()} sort={ascending} sortMode="manual" />)
  expect(animate).toHaveBeenCalledTimes(2)
})

test('skips large tables and glides at the limit of 100 visible records', () => {
  const many = Array.from({ length: 101 }, (_, id) => ({ id, name: String(101 - id).padStart(3, '0') }))

  render(<DataTable columns={columns} rows={many} />)
  act(() => {
    element('thead button').click()
  })
  expect(animate).not.toHaveBeenCalled()
  expect(container.querySelector('[data-ui-motion-key]')).toBeNull()

  const hidden = element('tbody tr')

  hidden.hidden = true
  act(() => {
    element('thead button').click()
  })
  expect(animate).toHaveBeenCalled()
  expect(animate.mock.contexts).not.toContain(hidden)
})

const tags = (names: string[]) => (
  <TagGroup>
    {names.map(name => (
      <span data-ui-tag data-ui-motion-key={name === 'Beta' ? 'ui-list-1' : undefined} key={name}>
        {name}
      </span>
    ))}
  </TagGroup>
)

test('only a committed tag removal glides siblings and fades an inert copy until cleanup', () => {
  render(tags(['Alpha']))
  render(tags(['Alpha', 'Beta', 'Gamma']))
  expect(animate).not.toHaveBeenCalled()
  expect(container.querySelectorAll('[data-ui-motion-key]')).toHaveLength(1)

  const beta = element('[data-ui-motion-key="ui-list-1"]')
  const gamma = element('[data-ui-tag]:last-child')

  render(tags(['Beta', 'Gamma']))
  expect(element('[data-ui-tag]')).toBe(beta)
  expect(beta.dataset.uiMotionKey).toBe('ui-list-1')
  expect(animate.mock.contexts).toContain(beta)
  expect(animate.mock.contexts).toContain(gamma)
  const ghost = element('[data-ui-motion-ghost]')

  expect(ghost.textContent).toBe('Alpha')
  expect(ghost.getAttribute('aria-hidden')).toBe('true')
  expect(ghost.inert).toBe(true)

  render(null)
  expect(ghost.parentElement).toBeNull()
  expect(cancel).toHaveBeenCalledTimes(3)
})

test('reduced motion skips glides and a preference change cancels a running exit', () => {
  container.dataset.uiMotion = 'reduce'
  render(<DataTable columns={columns} rows={rows} />)
  act(() => {
    element('thead button').click()
  })
  expect(element('tbody tr').textContent).toBe('Alpha')
  expect(animate).not.toHaveBeenCalled()

  delete container.dataset.uiMotion
  render(tags(['Alpha', 'Beta', 'Gamma']))
  render(tags(['Beta', 'Gamma']))
  expect(container.querySelector('[data-ui-motion-ghost]')).not.toBeNull()
  preference.matches = true
  // A real MediaQueryListEvent carries the new state; the watcher reads it from the event.
  preference.dispatchEvent(Object.assign(new Event('change'), { matches: true }))
  expect(container.querySelector('[data-ui-motion-ghost]')).toBeNull()
  animate.mockClear()
  render(tags(['Gamma']))
  expect(animate).not.toHaveBeenCalled()
  expect(container.textContent).toBe('Gamma')
})
