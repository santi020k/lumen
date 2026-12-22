// @vitest-environment jsdom
import { act, createElement, isValidElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  Badge,
  DataTable,
  type DataTableColumn,
  type DataTableProps,
  type DataTableRow,
  type DataTableSort
} from './index.js'

let container: HTMLDivElement
let root: Root

const columns: DataTableColumn[] = [
  { key: 'name', header: 'Client', sortable: true },
  { key: 'email', header: 'Email', secondary: true },
  {
    key: 'plan',
    header: 'Plan',
    secondary: true,
    render: cell => <Badge variant="info">{typeof cell === 'string' ? cell : ''}</Badge>
  },
  { key: 'total', header: 'Total', numeric: true, record: 'trailing' }
]
const rows: DataTableRow[] = [
  { id: 'b', name: 'Beta', email: 'beta@example.com', plan: 'Team', total: 20 },
  { id: 'a', name: 'Alpha', email: 'alpha@example.com', plan: 'Solo', total: 10 }
]

const run = async (action: () => void) =>
  act(async () => {
    await Promise.resolve()
    action()
  })
const render = (props: DataTableProps = {}) =>
  run(() => {
    root.render(<DataTable columns={columns} rows={rows} {...props} />)
  })
const element = (selector: string): HTMLElement => {
  const value = container.querySelector(selector)

  if (!(value instanceof HTMLElement)) throw new Error(`Missing ${selector}`)

  return value
}
const classesOf = (selector: string): string[] => [...element(selector).classList]
const bodyRows = () => [...container.querySelectorAll<HTMLTableRowElement>('tbody tr')]

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

describe('DataTable layout props', () => {
  it('maps layout and stickyHeader onto the root and keeps the default scroll layout unmarked', async () => {
    await render()
    expect(classesOf('.ui-data-table')).toEqual(['ui-data-table'])

    await render({ layout: 'condensed', stickyHeader: true })
    expect(classesOf('.ui-data-table')).toEqual([
      'ui-data-table',
      'ui-table-wrap--condensed',
      'ui-table-wrap--sticky-header'
    ])

    await render({ layout: 'records' })
    expect(classesOf('.ui-data-table')).toEqual(['ui-data-table', 'ui-table-wrap--records'])
  })

  it('renders record labels only in the records layout', async () => {
    await render({ layout: 'condensed' })
    expect(container.querySelector('.ui-table__label')).toBeNull()

    await render({ layout: 'records' })
    expect(element('[data-value="b"] td:last-child .ui-table__label').textContent).toBe('Total')
  })
})

describe('DataTable record slots', () => {
  it('makes the first column the title by default and marks explicit slots on body cells only', async () => {
    await render()

    expect(classesOf('thead th:nth-child(1)')).toEqual(['ui-table__cell--title'])
    expect(element('thead th:nth-child(4)').hasAttribute('class')).toBe(false)
    expect(classesOf('[data-value="b"] td:nth-child(1)')).toEqual(['ui-table__cell--title'])
    expect(classesOf('[data-value="b"] td:nth-child(4)')).toEqual(['ui-table__cell--trailing'])
  })

  it('honors an explicit title, keeps wide as an alias and lets record win over wide', async () => {
    await render({
      columns: [
        { key: 'name', header: 'Client', record: 'meta', wide: true },
        { key: 'email', header: 'Email', wide: true },
        { key: 'plan', header: 'Plan', record: 'title' },
        { key: 'total', header: 'Total', record: 'actions' }
      ]
    })

    expect(classesOf('[data-value="b"] td:nth-child(1)')).toEqual(['ui-table__cell--meta'])
    expect(classesOf('[data-value="b"] td:nth-child(2)')).toEqual(['ui-table__cell--wide'])
    expect(classesOf('[data-value="b"] td:nth-child(3)')).toEqual(['ui-table__cell--title'])
    expect(classesOf('[data-value="b"] td:nth-child(4)')).toEqual(['ui-table__cell--actions'])
    expect(classesOf('thead th:nth-child(3)')).toEqual(['ui-table__cell--title'])
    expect(element('thead th:nth-child(1)').hasAttribute('class')).toBe(false)
  })

  it('leaves the selection column without a slot and gives the title to the first data column', async () => {
    await render({ selectable: true })

    expect(classesOf('thead th:first-child')).toEqual(['ui-data-table__selection'])
    expect(classesOf('[data-value="b"] td:first-child')).toEqual(['ui-data-table__selection'])
    expect(classesOf('[data-value="b"] td:nth-child(2)')).toEqual(['ui-table__cell--title'])
  })

  it('folds secondary values under the title in column order, using rendered content', async () => {
    await render()

    expect(classesOf('thead th:nth-child(2)')).toEqual(['ui-table__cell--secondary'])
    expect(classesOf('[data-value="b"] td:nth-child(2)')).toEqual(['ui-table__cell--secondary'])
    expect(classesOf('[data-value="b"] td:nth-child(3)')).toEqual(['ui-table__cell--secondary'])

    const title = element('[data-value="b"] td:nth-child(1)')
    const fold = title.lastElementChild

    expect(title.querySelector('.ui-table__value')?.textContent).toBe('Beta')
    // The folded title keeps its own value for DOM sorting, as in the Astro markup.
    expect(title.dataset.sortValue).toBe('Beta')
    expect(fold?.className).toBe('ui-table__meta ui-table__narrow')
    expect([...(fold?.children ?? [])].map(item => item.outerHTML)).toEqual([
      '<span>beta@example.com</span>',
      '<span><span class="ui-badge ui-badge--info" data-variant="info">Team</span></span>'
    ])
    expect(container.querySelectorAll('.ui-table__narrow')).toHaveLength(2)
  })

  it('leaves empty secondary values out of the fold and omits an empty fold', async () => {
    await render({
      columns: [
        { key: 'name', header: 'Client' },
        { key: 'email', header: 'Email', secondary: true },
        { key: 'plan', header: 'Plan', secondary: true, render: cell => (cell === 'Team' ? cell : null) },
        { key: 'total', header: 'Total', secondary: true, render: cell => typeof cell === 'number' && cell > 15 }
      ],
      rows: [
        { id: 'b', name: 'Beta', email: '', plan: 'Team', total: 20 },
        { id: 'a', name: 'Alpha', plan: 'Solo', total: 10 }
      ]
    })

    expect(element('[data-value="b"] .ui-table__narrow').innerHTML).toBe('<span>Team</span>')
    expect(container.querySelector('[data-value="a"] .ui-table__narrow')).toBeNull()
    expect(element('[data-value="a"] td:first-child').hasAttribute('data-sort-value')).toBe(false)
    expect(classesOf('[data-value="a"] td:nth-child(2)')).toEqual(['ui-table__cell--secondary'])
  })

  it('adds no fold without secondary columns or a title column', async () => {
    await render({ columns: [{ key: 'name', header: 'Client' }] })
    expect(container.querySelector('.ui-table__narrow')).toBeNull()

    await render({
      columns: [
        { key: 'name', header: 'Client', record: 'meta' },
        { key: 'email', header: 'Email', record: 'wide', secondary: true }
      ]
    })
    expect(container.querySelector('.ui-table__cell--title')).toBeNull()
    expect(container.querySelector('.ui-table__narrow')).toBeNull()
    // Nothing repeats the secondary value, so the column stays visible.
    expect(classesOf('[data-value="b"] td:nth-child(2)')).toEqual(['ui-table__cell--wide'])
  })

  it('keeps secondary columns visible when every free column is secondary, so no data disappears', async () => {
    const secondaryOnly: DataTableColumn[] = [
      { key: 'name', header: 'Client', secondary: true },
      { key: 'email', header: 'Email', secondary: true }
    ]

    await render({ columns: secondaryOnly })
    expect(container.querySelector('.ui-table__cell--secondary')).toBeNull()
    expect(container.querySelector('.ui-table__narrow')).toBeNull()
    expect(element('[data-value="b"] td:nth-child(2)').textContent).toBe('beta@example.com')

    await render({ columns: secondaryOnly, rows: [], loading: true })
    expect(container.querySelector('.ui-table__cell--secondary')).toBeNull()
  })

  it('keeps only the first explicit title column', async () => {
    await render({
      columns: [
        { key: 'name', header: 'Client' },
        { key: 'email', header: 'Email', record: 'title' },
        { key: 'plan', header: 'Plan', record: 'title', secondary: true }
      ]
    })

    expect(container.querySelectorAll('thead .ui-table__cell--title')).toHaveLength(1)
    expect(classesOf('thead th:nth-child(2)')).toEqual(['ui-table__cell--title'])
    expect(element('[data-value="b"] td:nth-child(1)').hasAttribute('class')).toBe(false)
    expect(classesOf('[data-value="b"] td:nth-child(2)')).toEqual(['ui-table__cell--title'])
    // The later title resolves as a plain secondary column that folds under the real title.
    expect(classesOf('[data-value="b"] td:nth-child(3)')).toEqual(['ui-table__cell--secondary'])
    expect(element('[data-value="b"] td:nth-child(2) .ui-table__narrow').textContent).toBe('Team')
  })

  it.each([{ record: 'heading' }, { record: 1 }, { secondary: 'yes' }])(
    'fails closed on a decoded column with an invalid record option: %j',
    async option => {
      await run(() => {
        const view: unknown = Reflect.apply(createElement, undefined, [
          DataTable,
          { columns: [{ key: 'name', ...option }], rows }
        ])

        if (!isValidElement(view)) throw new Error('Expected table element')

        root.render(view)
      })
      expect(container.querySelectorAll('th')).toHaveLength(0)
      expect(container.querySelectorAll('tbody tr')).toHaveLength(0)
    }
  )
})

describe('DataTable loading and empty states', () => {
  it('shows an empty row spanning every column, including selection', async () => {
    await render({ rows: [], selectable: true })

    const cells = container.querySelectorAll('tbody td')
    const cell = element('tbody td')

    expect(bodyRows()).toHaveLength(1)
    expect(cells).toHaveLength(1)
    expect(cell.className).toBe('ui-table__empty')
    expect(cell.getAttribute('colspan')).toBe('5')
    expect(cell.getAttribute('role')).toBe('cell')
    expect(element('tbody tr').getAttribute('role')).toBe('row')
    expect(cell.textContent).toBe('No records')
    expect(container.querySelector('[data-ui-datatable-row]')).toBeNull()
    expect(element('.ui-data-table').hasAttribute('aria-busy')).toBe(false)
    expect(element('[role="status"]').textContent).toBe('')
    expect(element('[data-ui-datatable-select-all]').hasAttribute('disabled')).toBe(true)
  })

  it('renders custom empty content', async () => {
    await render({ rows: [], empty: <strong>No clients yet</strong> })

    expect(element('.ui-table__empty').innerHTML).toBe('<strong>No clients yet</strong>')
    expect(element('.ui-table__empty').getAttribute('colspan')).toBe('4')
  })

  it('renders no empty row for empty={null}', async () => {
    await render({ rows: [], empty: null })

    expect(container.querySelector('.ui-table__empty')).toBeNull()
    expect(bodyRows()).toHaveLength(0)
  })

  it('replaces the empty row with hidden placeholder rows while loading', async () => {
    await render({ rows: [], loading: true, selectable: true })

    const skeletonRows = bodyRows()

    expect(element('[role="status"]').closest('[aria-busy="true"]')).toBeNull()
    expect(element('.ui-data-table > table').getAttribute('aria-busy')).toBe('true')
    expect(skeletonRows).toHaveLength(3)
    expect(container.querySelector('.ui-table__empty')).toBeNull()
    expect(container.querySelector('[data-ui-datatable-row]')).toBeNull()

    for (const row of skeletonRows) {
      expect(row.className).toBe('ui-table__skeleton-row')
      expect(row.closest('tbody')?.getAttribute('aria-hidden')).toBe('true')
      expect(row.hasAttribute('aria-hidden')).toBe(false)
      expect(row.hasAttribute('role')).toBe(false)
      expect(row.querySelectorAll('td[role]')).toHaveLength(0)
      expect(row.querySelectorAll('td > .ui-skeleton.ui-skeleton--text')).toHaveLength(5)
      expect(row.querySelector('input, button')).toBeNull()
      // Placeholder cells keep their column's classes so hidden secondary columns stay aligned.
      expect([...row.cells].map(cell => cell.className)).toEqual([
        'ui-data-table__selection',
        'ui-table__cell--title',
        'ui-table__cell--secondary',
        'ui-table__cell--secondary',
        'ui-table__cell--trailing'
      ])
    }

    expect(element('[data-ui-datatable-select-all]').hasAttribute('disabled')).toBe(true)
  })

  it('mounts an empty client status before announcing a load without rerendering records', async () => {
    const renderName = vi.fn(() => 'Ada')
    const firstCommit = vi.fn()
    await run(() => {
      root.render(
        <div
          ref={host => {
            if (host) firstCommit(host.querySelector('[role="status"]')?.textContent)
          }}
        >
          <DataTable loading rows={[{ id: 'a', name: 'Ada' }]} columns={[{ key: 'name', render: renderName }]} />
        </div>
      )
    })

    expect(firstCommit).toHaveBeenCalledExactlyOnceWith('')
    expect(element('[role="status"]').textContent).toBe('Loading rows')
    expect(renderName).toHaveBeenCalledTimes(1)
  })

  it('keeps a visually hidden status before the table and fills it only while loading', async () => {
    await render({ loading: true, loadingLabel: 'Fetching clients' })

    const status = element('.ui-data-table > [role="status"]')

    expect(status.className).toBe('ui-sr-only')
    expect(status.textContent).toBe('Fetching clients')
    expect(status.nextElementSibling?.tagName).toBe('TABLE')
    expect(bodyRows().map(row => row.dataset.value)).toEqual(['b', 'a'])
    expect(container.querySelector('.ui-table__skeleton-row')).toBeNull()

    // The same live region stays mounted, so assistive technology hears the next change.
    await render({ loading: false })
    expect(element('[role="status"]')).toBe(status)
    expect(status.textContent).toBe('')
    expect(element('.ui-data-table > table').hasAttribute('aria-busy')).toBe(false)

    await render({ rows: [], loading: true })
    expect(element('[role="status"]')).toBe(status)
    expect(status.textContent).toBe('Loading rows')
  })

  it.each([
    [0, 0],
    [5, 5],
    [2.5, 2],
    [-1, 0],
    [1000, 100],
    [Number.NaN, 3],
    [Number.POSITIVE_INFINITY, 3]
  ])('renders loadingRows %s as %s placeholder rows', async (loadingRows, expected) => {
    await render({ rows: [], loading: true, loadingRows })

    expect(container.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(expected)
  })

  it('keeps headers sortable without counting placeholder rows', async () => {
    const onSortChange = vi.fn<(sort: DataTableSort | null) => void>()

    await render({ rows: [], loading: true, onSortChange })
    await run(() => {
      element('thead th:first-child button').click()
    })

    expect(onSortChange).toHaveBeenCalledExactlyOnceWith({ key: 'name', direction: 'ascending' })
    expect(container.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(3)
    expect(container.querySelector('[data-ui-datatable-row]')).toBeNull()
  })

  it('renders the same states without a browser', () => {
    const markup = renderToStaticMarkup(<DataTable columns={columns} rows={[]} loading loadingRows={1} />)

    expect(markup).toContain(
      '<span class="ui-sr-only" role="status">Loading rows</span><table role="table" aria-busy="true">'
    )
    expect(renderToStaticMarkup(<DataTable columns={columns} rows={[]} />)).toContain(
      '<span class="ui-sr-only" role="status"></span><table role="table">'
    )
    expect(markup).toContain(
      '<tbody aria-hidden="true" role="rowgroup"><tr class="ui-table__skeleton-row"><td class="ui-table__cell--title"><span class="ui-skeleton ui-skeleton--text"></span></td>'
    )
  })
})

describe('DataTable sorting cycle', () => {
  const order = () => bodyRows().map(row => row.dataset.value)

  it('returns single sorting to the original order on the third activation', async () => {
    const onSortChange = vi.fn<(sort: DataTableSort | null) => void>()

    await render({ onSortChange })

    for (let index = 0; index < 3; index += 1) {
      await run(() => {
        element('thead th:first-child button').click()
      })
    }

    expect(order()).toEqual(['b', 'a'])
    expect(element('thead th:first-child').getAttribute('aria-sort')).toBe('none')
    expect(onSortChange.mock.calls).toEqual([
      [{ key: 'name', direction: 'ascending' }],
      [{ key: 'name', direction: 'descending' }],
      [null]
    ])
  })

  it('keeps toggling the primary column with multiSort', async () => {
    await render({ multiSort: true })

    for (let index = 0; index < 3; index += 1) {
      await run(() => {
        element('thead th:first-child button').click()
      })
    }

    expect(order()).toEqual(['a', 'b'])
    expect(element('thead th:first-child').getAttribute('aria-sort')).toBe('ascending')
  })
})

describe('DataTable expand toggle', () => {
  const renderDetails = () => <p>Details</p>
  const togglesIn = () =>
    [...(bodyRows()[0]?.cells ?? [])].map(cell => cell.querySelector('.ui-data-table__expand') !== null)

  it('sits in the title cell when the first column is secondary', async () => {
    await render({
      columns: [
        { key: 'email', header: 'Email', secondary: true },
        { key: 'name', header: 'Client' }
      ],
      renderDetails
    })

    expect(togglesIn()).toEqual([false, true])
    expect(element('[data-value="b"] td:nth-child(2)').className).toBe('ui-table__cell--title')
  })

  it('sits in the first column that is not secondary when no column is the title', async () => {
    await render({
      columns: [
        { key: 'email', header: 'Email', secondary: true },
        { key: 'name', header: 'Client', record: 'meta' }
      ],
      renderDetails
    })

    expect(togglesIn()).toEqual([false, true])
  })

  it('stays in the first column when it is the title', async () => {
    await render({ renderDetails })

    expect(togglesIn()).toEqual([true, false, false, false])
    expect(element('.ui-data-table__expand').getAttribute('aria-label')).toBe('Expand record: Beta')
  })
})
