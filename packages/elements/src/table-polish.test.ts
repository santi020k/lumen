// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { defineLumenElements, LumenDataTableElement } from './define.js'

interface ObserverRecord {
  disconnect: ReturnType<typeof vi.fn>
  observe: ReturnType<typeof vi.fn>
  update: () => void
}

const observers: ObserverRecord[] = []

class MockResizeObserver {
  constructor(update: () => void) {
    observers.push({ disconnect: this.disconnect, observe: this.observe, update })
  }

  disconnect = vi.fn()
  observe = vi.fn()
}

vi.stubGlobal('ResizeObserver', MockResizeObserver)

let nextFrame = 0
const frames = new Map<number, FrameRequestCallback>()

vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
  nextFrame += 1
  frames.set(nextFrame, callback)

  return nextFrame
})
vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))

const flushFrames = (): void => {
  const queued = [...frames.values()]

  frames.clear()

  for (const callback of queued) callback(0)
}

const required = <Value>(value: Value | null | undefined): Value => {
  if (value === null || value === undefined) throw new Error('Expected the value to exist.')

  return value
}

beforeAll(() => {
  defineLumenElements(['Avatar', 'Badge', 'DataTable', 'Progress', 'Table'])
})

afterEach(() => {
  document.body.replaceChildren()
  observers.length = 0
  frames.clear()
})

const tableMarkup =
  '<table><thead><tr><th scope="col">Plan</th></tr></thead><tbody><tr><td>Starter</td></tr></tbody></table>'

const createTable = (attributes: Record<string, string> = {}) => {
  const element = document.createElement('lumen-table')

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  element.innerHTML = tableMarkup

  const table = required(element.querySelector('table'))

  document.body.append(element)

  return { element, table }
}

const sizeViewport = (viewport: HTMLElement, size: { content: number; width: number }): void => {
  Object.defineProperties(viewport, {
    clientWidth: { configurable: true, get: () => size.width },
    scrollWidth: { configurable: true, get: () => size.content }
  })
}

describe('lumen-table layout attributes', () => {
  it('maps condensed and sticky-header to wrapper classes', () => {
    const { element } = createTable({ layout: 'condensed', 'sticky-header': '' })

    expect(element.classList.contains('ui-table-wrap')).toBe(true)
    expect(element.classList.contains('ui-table-wrap--condensed')).toBe(true)
    expect(element.classList.contains('ui-table-wrap--sticky-header')).toBe(true)

    element.setAttribute('sticky-header', 'false')
    element.setAttribute('layout', 'records')

    expect(element.classList.contains('ui-table-wrap--sticky-header')).toBe(false)
    expect(element.classList.contains('ui-table-wrap--condensed')).toBe(false)
    expect(element.classList.contains('ui-table-wrap--records')).toBe(true)
  })

  it('makes a sticky-header host a focusable, named region and removes only its own defaults', () => {
    const { element } = createTable({ 'sticky-header': '' })

    expect(element.getAttribute('role')).toBe('region')
    expect(element.getAttribute('tabindex')).toBe('0')
    expect(element.getAttribute('aria-label')).toBe('Table')

    element.setAttribute('aria-labelledby', 'plans-title')
    expect(element.hasAttribute('aria-label')).toBe(false)

    element.setAttribute('tabindex', '-1')
    element.setAttribute('sticky-header', 'false')

    expect(element.hasAttribute('role')).toBe(false)
    expect(element.getAttribute('tabindex')).toBe('-1')
    expect(element.getAttribute('aria-labelledby')).toBe('plans-title')

    const authored = createTable({ 'aria-label': 'Plans', role: 'group', 'sticky-header': 'true' }).element

    expect(authored.getAttribute('aria-label')).toBe('Plans')
    expect(authored.getAttribute('role')).toBe('group')
    expect(authored.getAttribute('tabindex')).toBe('0')

    const plain = createTable().element

    expect(plain.hasAttribute('role')).toBe(false)
    expect(plain.hasAttribute('tabindex')).toBe(false)
  })

  it('hands the sticky-header region to the scroll-cue viewport and takes it back', () => {
    const { element } = createTable({ 'scroll-cue': '', 'sticky-header': '' })
    const viewport = required(element.querySelector<HTMLElement>('[data-scroll-cue-viewport]'))

    expect(element.hasAttribute('role')).toBe(false)
    expect(element.hasAttribute('aria-label')).toBe(false)
    expect(viewport.getAttribute('role')).toBe('region')
    expect(viewport.getAttribute('aria-label')).toBe('Table')
    expect(viewport.classList.contains('ui-table-wrap--sticky-header')).toBe(true)

    element.setAttribute('scroll-cue', 'false')

    expect(element.getAttribute('role')).toBe('region')
    expect(element.getAttribute('tabindex')).toBe('0')
    expect(element.getAttribute('aria-label')).toBe('Table')

    element.setAttribute('scroll-cue', '')

    // The defaults were never authored, so the viewport doesn't keep them after the cue turns off.
    expect(element.hasAttribute('role')).toBe(false)
    expect(required(element.querySelector('[data-scroll-cue-viewport]')).getAttribute('role')).toBe('region')
    element.removeAttribute('sticky-header')
    element.removeAttribute('scroll-cue')
    expect(element.hasAttribute('role')).toBe(false)
    expect(element.hasAttribute('aria-label')).toBe(false)
    expect(element.getAttribute('data-slot')).toBe('table')
  })

  it('preserves both hydration slots and their table when the scroll cue changes', async () => {
    const host = document.createElement('lumen-table')
    host.setAttribute('scroll-cue', '')
    host.setAttribute('aria-label', 'Invoices')
    host.innerHTML = '<div hidden data-scroll-cue-message></div><div data-scroll-cue-viewport><table></table></div>'
    const message = required(host.firstElementChild)
    const viewport = required(host.lastElementChild)
    const table = required(viewport.firstElementChild)
    document.body.append(host)
    expect(host.firstElementChild).toBe(message)
    expect(viewport.getAttribute('aria-label')).toBe('Invoices')
    expect(table.parentElement).toBe(viewport)
    const next = document.createElement('table')
    viewport.replaceChildren(next)
    await Promise.resolve()
    host.removeAttribute('scroll-cue')
    expect(host.children).toHaveLength(2)
    expect(host.firstElementChild).toBe(message)
    expect(message.childNodes).toHaveLength(0)
    expect(viewport.hasAttribute('role')).toBe(false)
    expect(next.parentElement).toBe(viewport)
    expect(host.getAttribute('aria-label')).toBe('Invoices')
    host.setAttribute('scroll-cue', '')
    expect(host.lastElementChild).toBe(viewport)
  })

  it('leaves the authored table in place without scroll-cue', () => {
    const { element, table } = createTable({ 'scroll-cue': 'false' })

    expect(table.parentElement).toBe(element)
    expect(element.querySelector('.ui-scroll-cue')).toBeNull()
    expect(element.classList.contains('ui-table-scroll')).toBe(false)
  })
})

describe('lumen-table scroll cue', () => {
  it('renders the Astro cue markup around the unchanged authored table', () => {
    const { element, table } = createTable({ glass: '', 'scroll-cue': '', 'sticky-first-column': 'true' })
    const [cue, viewport] = [...element.children]

    expect(element.classList.contains('ui-table-scroll')).toBe(true)
    expect(element.hasAttribute('data-ui-scroll-cue')).toBe(true)
    expect(element.classList.contains('ui-table-wrap')).toBe(false)
    // Only the viewport is the table slot, as in the Astro and React markup.
    expect(element.hasAttribute('data-slot')).toBe(false)
    expect(cue?.className).toBe('ui-scroll-cue')
    expect(cue?.hasAttribute('data-scroll-cue-message')).toBe(true)
    expect(cue?.getAttribute('data-slot')).toBe('scroll-cue')
    expect(cue?.hasAttribute('hidden')).toBe(true)
    expect(cue?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(cue?.querySelector('span')?.textContent).toBe('Scroll horizontally to compare')
    expect(viewport?.classList.contains('ui-table-wrap')).toBe(true)
    expect(viewport?.classList.contains('ui-table-wrap--glass')).toBe(true)
    expect(viewport?.classList.contains('ui-table-wrap--sticky-column')).toBe(true)
    expect(viewport?.hasAttribute('data-scroll-cue-viewport')).toBe(true)
    expect(viewport?.getAttribute('data-slot')).toBe('table')
    expect(viewport?.getAttribute('role')).toBe('region')
    expect(viewport?.getAttribute('tabindex')).toBe('0')
    expect(viewport?.getAttribute('aria-label')).toBe('Table')
    expect(table.parentElement).toBe(viewport)
    expect(table.outerHTML).toBe(tableMarkup)
  })

  it('uses a custom label and updates it', () => {
    const { element } = createTable({ 'scroll-cue': 'Swipe to compare plans' })
    const label = required(element.querySelector('.ui-scroll-cue > span'))

    expect(label.textContent).toBe('Swipe to compare plans')

    element.setAttribute('scroll-cue', 'Compare plans')

    expect(element.querySelector('.ui-scroll-cue > span')).toBe(label)
    expect(label.textContent).toBe('Compare plans')
    expect(element.querySelectorAll('.ui-scroll-cue')).toHaveLength(1)
  })

  it('moves the host region semantics to the viewport and restores them', () => {
    const { element } = createTable({
      'aria-describedby': 'plans-note',
      'aria-label': 'Plans',
      role: 'group',
      'scroll-cue': '',
      tabindex: '-1'
    })
    const viewport = required(element.querySelector<HTMLElement>('[data-scroll-cue-viewport]'))

    for (const name of ['aria-describedby', 'aria-label', 'role', 'tabindex']) {
      expect(element.hasAttribute(name)).toBe(false)
    }
    expect(viewport.getAttribute('aria-label')).toBe('Plans')
    expect(viewport.getAttribute('role')).toBe('group')
    expect(viewport.getAttribute('tabindex')).toBe('-1')
    expect(viewport.getAttribute('aria-describedby')).toBe('plans-note')

    element.setAttribute('aria-label', 'Pricing plans')

    expect(element.hasAttribute('aria-label')).toBe(false)
    expect(viewport.getAttribute('aria-label')).toBe('Pricing plans')

    element.removeAttribute('scroll-cue')

    expect(element.getAttribute('aria-label')).toBe('Pricing plans')
    expect(element.getAttribute('role')).toBe('group')
    expect(element.getAttribute('tabindex')).toBe('-1')
    expect(element.getAttribute('aria-describedby')).toBe('plans-note')
  })

  it('names the viewport by aria-labelledby without a fallback label', () => {
    const { element } = createTable({ 'aria-labelledby': 'plans-title', 'scroll-cue': '' })
    const viewport = required(element.querySelector<HTMLElement>('[data-scroll-cue-viewport]'))

    expect(viewport.getAttribute('aria-labelledby')).toBe('plans-title')
    expect(viewport.hasAttribute('aria-label')).toBe(false)
  })

  it('shows the cue only while the table overflows and describes the viewport with it', () => {
    const { element, table } = createTable({ 'aria-describedby': 'plans-note', 'scroll-cue': '' })
    const cue = required(element.querySelector<HTMLElement>('.ui-scroll-cue'))
    const viewport = required(element.querySelector<HTMLElement>('[data-scroll-cue-viewport]'))
    const observer = required(observers[0])
    const size = { content: 500, width: 300 }

    expect(observer.observe).toHaveBeenCalledWith(viewport)
    expect(observer.observe).toHaveBeenCalledWith(table)
    expect(cue.hidden).toBe(true)

    sizeViewport(viewport, size)
    observer.update()
    flushFrames()

    expect(cue.hidden).toBe(false)
    expect(cue.id).not.toBe('')
    expect(viewport.getAttribute('aria-describedby')).toBe(`plans-note ${cue.id}`)

    size.width = 499
    observer.update()
    flushFrames()

    expect(cue.hidden).toBe(true)
    expect(viewport.getAttribute('aria-describedby')).toBe('plans-note')

    size.width = 0
    observer.update()
    flushFrames()

    expect(cue.hidden).toBe(true)
  })

  it('keeps the cue for condensed tables and removes it for records', () => {
    const { element, table } = createTable({ layout: 'condensed', 'scroll-cue': '' })
    const observer = required(observers[0])

    expect(element.querySelector('.ui-scroll-cue')).not.toBeNull()
    expect(
      required(element.querySelector('[data-scroll-cue-viewport]')).classList.contains('ui-table-wrap--condensed')
    ).toBe(true)

    const disconnects = observer.disconnect.mock.calls.length

    element.setAttribute('layout', 'records')

    expect(element.querySelector('.ui-scroll-cue, [data-scroll-cue-viewport]')).toBeNull()
    expect(table.parentElement).toBe(element)
    expect(element.classList.contains('ui-table-scroll')).toBe(false)
    expect(element.hasAttribute('data-ui-scroll-cue')).toBe(false)
    expect(element.classList.contains('ui-table-wrap--records')).toBe(true)
    expect(observer.disconnect.mock.calls.length).toBeGreaterThan(disconnects)
  })

  it('disconnects observers and rebinds once on reconnect', () => {
    const { element } = createTable({ 'scroll-cue': '' })
    const observer = required(observers[0])
    const disconnects = observer.disconnect.mock.calls.length

    expect(observers).toHaveLength(1)

    element.remove()

    expect(observer.disconnect.mock.calls.length).toBeGreaterThan(disconnects)

    document.body.append(element)

    expect(observers).toHaveLength(2)
    expect(element.querySelectorAll('.ui-scroll-cue')).toHaveLength(1)
    expect(element.querySelectorAll('[data-scroll-cue-viewport]')).toHaveLength(1)
  })

  it('moves children appended later into the viewport', async () => {
    const element = document.createElement('lumen-table')

    element.setAttribute('scroll-cue', '')
    document.body.append(element)

    const table = document.createElement('table')

    element.append(table)
    await Promise.resolve()

    expect(table.parentElement).toBe(element.querySelector('[data-scroll-cue-viewport]'))
    expect(observers[0]?.observe).toHaveBeenCalledWith(table)
  })
})

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email', secondary: true },
  { key: 'team', label: 'Team', secondary: true },
  { key: 'amount', label: 'Amount', numeric: true, record: 'trailing' as const },
  { key: 'notes', label: 'Notes', record: 'wide' as const }
]

const rows = [
  { amount: 20, email: 'ada@example.com', id: 'a', name: 'Ada', notes: 'First', team: 'Core' },
  { amount: 5, email: '', id: 'b', name: 'Grace', notes: 'Second', team: '' }
]

const createDataTable = (attributes: Record<string, string> = {}) => {
  const element = new LumenDataTableElement()

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  element.columns = columns
  element.rows = rows
  document.body.append(element)

  return element
}

describe('lumen-data-table records', () => {
  it('applies record slot and secondary classes and folds secondary values under the title', () => {
    const element = createDataTable()
    const headers = [...element.querySelectorAll('thead th')].map(cell => cell.className)
    const first = [...required(element.querySelector<HTMLTableRowElement>('tbody tr[data-value="a"]')).cells]

    expect(headers).toEqual(['ui-table__cell--title', 'ui-table__cell--secondary', 'ui-table__cell--secondary', '', ''])
    expect(first.map(cell => cell.className)).toEqual([
      'ui-table__cell--title',
      'ui-table__cell--secondary',
      'ui-table__cell--secondary',
      'ui-table__cell--trailing',
      'ui-table__cell--wide'
    ])

    const meta = required(first[0]?.querySelector(':scope > .ui-table__meta.ui-table__narrow'))

    expect(meta.previousElementSibling?.className).toBe('ui-table__value')
    expect([...meta.children].map(child => [child.tagName, child.textContent])).toEqual([
      ['SPAN', 'ada@example.com'],
      ['SPAN', 'Core']
    ])
    expect(element.querySelector('tbody tr[data-value="b"] .ui-table__meta')).toBeNull()
  })

  it('never folds a secondary title column into itself', () => {
    const element = new LumenDataTableElement()

    element.columns = [
      { key: 'name', label: 'Name', record: 'title', secondary: true },
      { key: 'email', label: 'Email', secondary: true }
    ]
    element.rows = [{ email: 'ada@example.com', id: 'a', name: 'Ada' }]
    document.body.append(element)

    const meta = required(element.querySelector('tbody td.ui-table__cell--title .ui-table__meta'))

    expect([...meta.children].map(child => child.textContent)).toEqual(['ada@example.com'])
  })

  it('honors an explicit title column', () => {
    const element = new LumenDataTableElement()

    element.columns = [
      { key: 'id', label: 'ID', secondary: true },
      { key: 'name', label: 'Name', record: 'title' },
      { key: 'menu', label: 'Actions', record: 'actions' },
      { key: 'meta', label: 'Updated', record: 'meta' }
    ]
    element.rows = [{ id: 'r1', menu: 'Open', meta: 'Today', name: 'Report' }]
    document.body.append(element)

    const cells = [...required(element.querySelector<HTMLTableRowElement>('tbody tr')).cells]

    expect(cells.map(cell => cell.className)).toEqual([
      'ui-table__cell--secondary',
      'ui-table__cell--title',
      'ui-table__cell--actions',
      'ui-table__cell--meta'
    ])
    expect(cells[1]?.querySelector('.ui-table__meta')?.textContent).toBe('r1')
    expect(cells[1]?.getAttribute('data-sort-value')).toBe('Report')
    expect(cells[0]?.querySelector('.ui-table__meta')).toBeNull()
  })

  it('keeps only the first explicit title column', () => {
    const element = new LumenDataTableElement()

    element.columns = [
      { key: 'name', label: 'Name', record: 'title' },
      { key: 'email', label: 'Email', record: 'title', secondary: true }
    ]
    element.rows = [{ email: 'ada@example.com', id: 'a', name: 'Ada' }]
    document.body.append(element)

    const cells = [...required(element.querySelector<HTMLTableRowElement>('tbody tr')).cells]

    expect(cells.map(cell => cell.className)).toEqual(['ui-table__cell--title', 'ui-table__cell--secondary'])
    expect(cells[0]?.querySelector('.ui-table__meta')?.textContent).toBe('ada@example.com')
    expect(element.querySelectorAll('thead .ui-table__cell--title')).toHaveLength(1)
  })

  it('keeps secondary columns visible when no title repeats their values', () => {
    const element = new LumenDataTableElement()

    element.columns = [
      { key: 'email', label: 'Email', secondary: true },
      { key: 'team', label: 'Team', secondary: true }
    ]
    element.rows = [{ email: 'ada@example.com', id: 'a', team: 'Core' }]
    document.body.append(element)

    expect(element.querySelector('.ui-table__cell--secondary, .ui-table__narrow')).toBeNull()

    element.rows = []
    element.setAttribute('loading', '')

    expect(element.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(3)
    expect(element.querySelector('.ui-table__cell--secondary')).toBeNull()
  })

  it('makes a sticky-header root a focusable, named region whose authored attributes win', () => {
    const element = createDataTable({ 'sticky-header': '' })

    expect(element.getAttribute('role')).toBe('region')
    expect(element.getAttribute('tabindex')).toBe('0')
    expect(element.getAttribute('aria-label')).toBe('Table')

    element.setAttribute('aria-label', 'Members')
    element.setAttribute('sticky-header', 'false')

    expect(element.getAttribute('aria-label')).toBe('Members')
    expect(element.hasAttribute('role')).toBe(false)
    expect(element.hasAttribute('tabindex')).toBe(false)

    const labelled = createDataTable({ 'aria-labelledby': 'members', 'sticky-header': '' })

    expect(labelled.hasAttribute('aria-label')).toBe(false)

    const renamed = createDataTable({ 'aria-label': 'Members', 'sticky-header': '' })

    renamed.removeAttribute('aria-label')
    expect(renamed.getAttribute('aria-label')).toBe('Table')
    renamed.setAttribute('aria-labelledby', 'members')
    expect(renamed.hasAttribute('aria-label')).toBe(false)
    expect(renamed.getAttribute('role')).toBe('region')
    expect(labelled.getAttribute('role')).toBe('region')
    expect(createDataTable().hasAttribute('role')).toBe(false)
  })

  it('maps condensed and sticky-header to root classes and labels only records cells', () => {
    const element = createDataTable({ layout: 'condensed', 'sticky-header': '' })

    expect(element.classList.contains('ui-table-wrap--condensed')).toBe(true)
    expect(element.classList.contains('ui-table-wrap--sticky-header')).toBe(true)
    expect(element.querySelectorAll('.ui-table__label')).toHaveLength(0)

    element.setAttribute('layout', 'records')

    expect(element.classList.contains('ui-table-wrap--condensed')).toBe(false)
    expect(element.querySelectorAll('.ui-table__label')).toHaveLength(columns.length * rows.length)
  })
})

describe('lumen-data-table loading and empty states', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const settleStatus = async (): Promise<void> => {
    flushFrames()
    await vi.advanceTimersByTimeAsync(100)
  }

  it('renders skeleton rows that are never selectable, sortable or counted', async () => {
    const element = new LumenDataTableElement()
    const changes: unknown[] = []

    element.setAttribute('selectable', '')
    element.setAttribute('loading', '')
    element.columns = [
      { key: 'name', label: 'Name', sortable: true },
      { key: 'team', label: 'Team', secondary: true }
    ]
    element.rows = []
    element.addEventListener('ui:data-table-selection-change', event => {
      if (event instanceof CustomEvent) {
        const detail: unknown = event.detail

        changes.push(detail)
      }
    })
    document.body.append(element)

    const status = required(element.querySelector('[role="status"]'))
    const skeletons = [...element.querySelectorAll<HTMLTableRowElement>('tbody tr')]

    expect(status.closest('[aria-busy="true"]')).toBeNull()
    expect(element.querySelector('table')?.getAttribute('aria-busy')).toBe('true')
    expect(status.className).toBe('ui-sr-only')
    expect(status.textContent).toBe('')
    await settleStatus()
    expect(status.textContent).toBe('Loading rows')
    expect(status.nextElementSibling?.tagName).toBe('TABLE')
    expect(skeletons).toHaveLength(3)

    for (const row of skeletons) {
      expect(row.className).toBe('ui-table__skeleton-row')
      expect(row.closest('tbody')?.getAttribute('aria-hidden')).toBe('true')
      expect(row.hasAttribute('aria-hidden')).toBe(false)
      expect(row.hasAttribute('role')).toBe(false)
      expect(row.hasAttribute('data-ui-datatable-row')).toBe(false)
      expect(row.querySelector('input')).toBeNull()
      expect([...row.cells].map(cell => [cell.className, cell.getAttribute('role')])).toEqual([
        ['ui-data-table__selection', null],
        ['ui-table__cell--title', null],
        ['ui-table__cell--secondary', null]
      ])
      expect(row.querySelectorAll(':scope > td > span.ui-skeleton.ui-skeleton--text')).toHaveLength(3)
    }

    const selectAll = required(element.querySelector<HTMLInputElement>('[data-ui-datatable-select-all]'))

    expect(selectAll.disabled).toBe(true)
    selectAll.click()
    required(element.querySelector<HTMLButtonElement>('[data-ui-datatable-sort-key="name"] button')).click()

    expect(selectAll.checked).toBe(false)
    expect(changes).toEqual([])
    expect(element.querySelectorAll('tbody tr.ui-table__skeleton-row')).toHaveLength(3)

    element.removeAttribute('loading')
    element.rows = [{ id: 'a', name: 'Ada', team: 'Core' }]

    expect(required(element.querySelector<HTMLInputElement>('[data-ui-datatable-select-all]')).disabled).toBe(false)
  })

  it('waits for a frame with an empty region before announcing the latest load once', async () => {
    const element = new LumenDataTableElement()
    const announcements: string[] = []
    element.setAttribute('loading', '')
    element.setAttribute('loading-label', 'Loading accounts')
    element.columns = [{ key: 'name' }]
    document.body.append(element)
    const status = required(element.querySelector('[role="status"]'))
    const observer = new MutationObserver(() => announcements.push(status.textContent))
    observer.observe(status, { characterData: true, childList: true, subtree: true })
    // Connecting and rendering can take longer than the announcement delay.
    await vi.advanceTimersByTimeAsync(500)
    element.rows = []
    element.setAttribute('loading-label', 'Loading orders')
    expect(element.querySelector('[role="status"]')).toBe(status)
    expect(status.textContent).toBe('')
    flushFrames()
    expect(status.textContent).toBe('')
    await vi.advanceTimersByTimeAsync(100)
    expect(announcements).toEqual(['Loading orders'])

    element.setAttribute('loading-label', 'Refreshing orders')
    expect(status.textContent).toBe('Refreshing orders')
    await Promise.resolve()
    expect(announcements).toEqual(['Loading orders', 'Refreshing orders'])
    observer.disconnect()
  })

  it.each(['before', 'after'])('does not announce a load cancelled %s the first frame', async timing => {
    const element = new LumenDataTableElement()
    element.setAttribute('loading', '')
    element.columns = [{ key: 'name' }]
    document.body.append(element)
    const status = required(element.querySelector('[role="status"]'))
    element.setAttribute('loading-label', 'Fetching clients')
    element.rows = [{ id: 'a', name: 'Ada' }]
    if (timing === 'after') flushFrames()
    expect(status.textContent).toBe('')
    element.removeAttribute('loading')
    await settleStatus()
    expect(element.querySelector('table')?.hasAttribute('aria-busy')).toBe(false)
    expect(status.textContent).toBe('')
    expect(element.querySelector('tbody')?.textContent).toBe('Ada')

    element.setAttribute('loading', '')
    expect(element.querySelector('[role="status"]')).toBe(status)
    expect(status.textContent).toBe('Fetching clients')
  })

  it('drops a pending announcement on disconnect and reads the latest label on reconnect', async () => {
    const element = new LumenDataTableElement()
    element.innerHTML = tableMarkup
    document.body.append(element)
    const status = required(element.querySelector('[role="status"]'))
    const table = required(element.querySelector('table'))
    element.setAttribute('loading', '')
    element.remove()
    expect(frames.size).toBe(0)
    await settleStatus()
    expect(status.textContent).toBe('')

    element.setAttribute('loading-label', 'Updating plans')
    document.body.append(element)
    expect(status.textContent).toBe('')
    await settleStatus()
    expect(element.querySelector('[role="status"]')).toBe(status)
    expect(element.firstElementChild).toBe(table)
    expect(status.textContent).toBe('Updating plans')
  })

  it('cancels an old timer when a loading table reconnects before the next frame', async () => {
    const element = new LumenDataTableElement()
    element.columns = [{ key: 'name' }]
    element.setAttribute('loading', '')
    document.body.append(element)
    flushFrames()
    element.remove()
    element.setAttribute('loading-label', 'Updating orders')
    document.body.append(element)
    const status = required(element.querySelector('[role="status"]'))
    await vi.advanceTimersByTimeAsync(500)
    expect(status.textContent).toBe('')
    await settleStatus()
    expect(status.textContent).toBe('Updating orders')
  })

  it('bounds loading-rows and updates the status label', async () => {
    const element = new LumenDataTableElement()

    element.setAttribute('loading', '')
    element.setAttribute('loading-rows', '500')
    element.columns = [{ key: 'name' }]
    document.body.append(element)

    expect(element.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(100)

    element.setAttribute('loading-rows', '1')

    expect(element.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(1)

    element.setAttribute('loading-rows', '2.7')

    expect(element.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(2)

    element.setAttribute('loading-rows', 'many')

    expect(element.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(3)

    element.setAttribute('loading-label', 'Fetching teammates')

    expect(element.querySelectorAll('[role="status"]')).toHaveLength(1)
    const status = required(element.querySelector('[role="status"]'))
    expect(status.textContent).toBe('')
    await settleStatus()
    expect(status.textContent).toBe('Fetching teammates')
    element.setAttribute('loading-label', 'Still fetching')
    expect(status.textContent).toBe('Still fetching')
  })

  it('renders the empty row once loading ends and keeps rows when loading again', async () => {
    const element = new LumenDataTableElement()

    element.setAttribute('selectable', '')
    element.setAttribute('loading', '')
    element.columns = [{ key: 'name' }, { key: 'team' }]
    document.body.append(element)
    element.removeAttribute('loading')
    await settleStatus()

    const empty = required(element.querySelector<HTMLTableCellElement>('tbody td.ui-table__empty'))
    const status = required(element.querySelector('[role="status"]'))

    expect(element.hasAttribute('aria-busy')).toBe(false)
    expect(status.textContent).toBe('')
    expect(element.querySelectorAll('tbody tr')).toHaveLength(1)
    expect(empty.getAttribute('role')).toBe('cell')
    expect(empty.parentElement?.getAttribute('role')).toBe('row')
    expect(empty.colSpan).toBe(3)
    expect(empty.textContent).toBe('No records')
    expect(empty.parentElement?.querySelector('input')).toBeNull()

    element.setAttribute('empty-label', 'No teammates yet')

    expect(element.querySelector('.ui-table__empty')?.textContent).toBe('No teammates yet')

    element.rows = [{ id: 'a', name: 'Ada', team: 'Core' }]
    element.setAttribute('loading', 'true')

    expect(element.querySelector('table')?.getAttribute('aria-busy')).toBe('true')
    expect(status.closest('[aria-busy="true"]')).toBeNull()
    // Re-rendering rows keeps the same live region in place.
    expect(element.querySelector('[role="status"]')).toBe(status)
    expect(element.firstElementChild).toBe(status)
    expect(status.textContent).toBe('Loading rows')
    expect(element.querySelectorAll('.ui-table__skeleton-row, .ui-table__empty')).toHaveLength(0)
    expect(element.querySelectorAll('tbody tr[data-ui-datatable-row]')).toHaveLength(1)
  })

  it('keeps an authored aria-busy and adds the status to authored tables', () => {
    const element = document.createElement('lumen-data-table')

    element.setAttribute('aria-busy', 'true')
    element.innerHTML = '<table><tbody><tr><td>Ada</td></tr></tbody></table>'
    document.body.append(element)

    expect(element.getAttribute('aria-busy')).toBe('true')

    element.setAttribute('loading', '')

    expect(element.firstElementChild?.tagName).toBe('TABLE')
    expect(element.lastElementChild?.getAttribute('role')).toBe('status')

    element.removeAttribute('loading')

    expect(element.querySelectorAll('[role="status"]')).toHaveLength(1)
    expect(element.querySelector('[role="status"]')?.textContent).toBe('')
    expect(element.hasAttribute('aria-busy')).toBe(false)
    expect(element.querySelectorAll('tbody tr')).toHaveLength(1)
  })
})

describe('row content components', () => {
  it('maps avatar sizes to modifier classes', () => {
    const avatar = document.createElement('lumen-avatar')

    avatar.setAttribute('size', 'sm')
    document.body.append(avatar)

    expect(avatar.classList.contains('ui-avatar--sm')).toBe(true)

    avatar.setAttribute('size', 'lg')

    expect(avatar.classList.contains('ui-avatar--sm')).toBe(false)
    expect(avatar.classList.contains('ui-avatar--lg')).toBe(true)

    avatar.setAttribute('size', 'md')

    expect([...avatar.classList]).toEqual(['ui-avatar'])
  })

  it('renders the info badge and a decorative dot first', () => {
    const badge = document.createElement('lumen-badge')

    badge.setAttribute('variant', 'info')
    badge.setAttribute('dot', '')
    badge.textContent = 'Invited'
    document.body.append(badge)

    expect(badge.classList.contains('ui-badge--info')).toBe(true)
    expect(badge.firstChild instanceof HTMLSpanElement ? badge.firstChild.outerHTML : '').toBe(
      '<span class="ui-status-dot" aria-hidden="true"></span>'
    )
    expect(badge.textContent).toBe('Invited')

    badge.setAttribute('dot', 'true')

    expect(badge.querySelectorAll('.ui-status-dot')).toHaveLength(1)

    badge.removeAttribute('dot')

    expect(badge.querySelector('.ui-status-dot')).toBeNull()
  })

  it('shows the progress value in a track and keeps updating it', () => {
    const progress = document.createElement('lumen-progress')

    progress.setAttribute('value', '1')
    progress.setAttribute('max', '3')
    progress.setAttribute('show-value', '')
    document.body.append(progress)

    const indicator = required(progress.querySelector<HTMLElement>('[data-slot="progress-indicator"]'))
    const value = required(progress.querySelector<HTMLElement>(':scope > .ui-progress__value'))

    expect(progress.classList.contains('ui-progress--with-value')).toBe(true)
    expect(progress.getAttribute('role')).toBe('progressbar')
    expect(indicator.parentElement?.className).toBe('ui-progress__track')
    expect(indicator.parentElement?.parentElement).toBe(progress)
    expect(indicator.parentElement?.nextElementSibling).toBe(value)
    expect(value.getAttribute('aria-hidden')).toBe('true')
    expect(value.textContent).toBe('33%')
    expect(progress.hasAttribute('aria-valuetext')).toBe(false)

    progress.setAttribute('value', '2')

    expect(progress.getAttribute('aria-valuenow')).toBe('2')
    expect(value.textContent).toBe('67%')

    progress.setAttribute('value-label', '2 of 3 files')

    expect(value.textContent).toBe('2 of 3 files')
    expect(progress.getAttribute('aria-valuetext')).toBe('2 of 3 files')

    progress.removeAttribute('show-value')

    expect(progress.classList.contains('ui-progress--with-value')).toBe(false)
    expect(indicator.parentElement).toBe(progress)
    expect(progress.querySelector('.ui-progress__track, .ui-progress__value')).toBeNull()
    expect(progress.hasAttribute('aria-valuetext')).toBe(false)
  })

  it('keeps an authored aria-valuetext without value-label', () => {
    const progress = document.createElement('lumen-progress')

    progress.setAttribute('aria-valuetext', 'Uploading')
    progress.setAttribute('value', '40')
    document.body.append(progress)
    progress.setAttribute('show-value', '')
    progress.removeAttribute('show-value')

    expect(progress.getAttribute('aria-valuetext')).toBe('Uploading')
  })
})
