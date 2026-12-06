// @vitest-environment jsdom
// cspell:words rowspan
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { bindLumenRecordTable } from './record-table.js'

const cleanups: (() => void)[] = []

const mount = (markup: string): HTMLDivElement => {
  const root = document.createElement('div')

  root.className = 'ui-table-wrap ui-table-wrap--records'
  root.innerHTML = markup
  document.body.append(root)

  return root
}

const bind = (root: HTMLElement): (() => void) => {
  const cleanup = bindLumenRecordTable(root)

  cleanups.push(cleanup)

  return cleanup
}

const query = (root: ParentNode, selector: string): Element => {
  const element = root.querySelector(selector)

  if (!element) throw new Error(`Expected ${selector}`)

  return element
}

const labels = (root: ParentNode, selector = 'tbody td'): (string | null)[] =>
  [...root.querySelectorAll(selector)].map(cell => cell.getAttribute('data-label'))

const roles = (root: ParentNode, selector: string): (string | null)[] =>
  [...root.querySelectorAll(selector)].map(element => element.getAttribute('role'))

// Mutation observers deliver in microtasks; a zero-delay timer runs after every queued delivery.
const flush = (): Promise<void> =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

const invoices = `<table>
  <caption>Invoices</caption>
  <thead><tr><th scope="col">Invoice</th><th scope="col">Client</th><th scope="col">Total</th></tr></thead>
  <tbody>
    <tr><th scope="row">INV-1</th><td>Example studio</td><td>COP 25,000</td></tr>
    <tr><th scope="row">INV-2</th><td>North works</td><td>COP 8,000</td></tr>
  </tbody>
</table>`

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()

  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('bindLumenRecordTable', () => {
  it('restores table roles on the table, row groups, rows, headers and cells', () => {
    const root = mount(invoices)

    bind(root)

    expect(query(root, 'table').getAttribute('role')).toBe('table')
    expect(roles(root, 'thead, tbody')).toEqual(['rowgroup', 'rowgroup'])
    expect(roles(root, 'tr')).toEqual(['row', 'row', 'row'])
    expect(roles(root, 'thead th')).toEqual(['columnheader', 'columnheader', 'columnheader'])
    expect(roles(root, 'tbody th')).toEqual(['rowheader', 'rowheader'])
    expect(roles(root, 'tbody td')).toEqual(['cell', 'cell', 'cell', 'cell'])
    expect(query(root, 'caption').hasAttribute('role')).toBe(false)
  })

  it('labels body cells from their column header without inserting elements', () => {
    const root = mount(invoices)
    const cell = query(root, 'tbody td')

    bind(root)

    expect(labels(root)).toEqual(['Client', 'Total', 'Client', 'Total'])
    expect(labels(root, 'tbody th')).toEqual([null, null])
    expect(labels(root, 'thead th')).toEqual([null, null, null])
    expect(cell.childElementCount).toBe(0)
    expect(cell.textContent).toBe('Example studio')
  })

  it('follows colspan and rowspan to the right column', () => {
    const root = mount(`<table>
      <thead>
        <tr><th rowspan="2">Name</th><th colspan="2">Contact</th><th>Plan</th></tr>
        <tr><th>Email</th><th>Phone</th></tr>
      </thead>
      <tbody>
        <tr><td rowspan="2">Ada</td><td>ada@example.com</td><td>555</td><td>Pro</td></tr>
        <tr><td>ada@work.example</td><td>556</td><td>Team</td></tr>
        <tr><td>Grace</td><td colspan="2">No contact</td><td>Free</td></tr>
        <tr><td colspan="4">Spans every column</td></tr>
      </tbody>
    </table>`)

    bind(root)

    expect(labels(root)).toEqual([
      'Name',
      'Email',
      'Phone',
      'Plan',
      'Email',
      'Phone',
      'Plan',
      'Name',
      // One cell over Email and Phone has no single header, so it has no label.
      null,
      'Plan',
      null
    ])
  })

  it('gives every column under a spanning header that header label', () => {
    const root = mount(`<table>
      <thead><tr><th colspan="2">Name</th><th>Role</th></tr></thead>
      <tbody><tr><td>Ada</td><td>Lovelace</td><td>Analyst</td></tr><tr><td colspan="2">Ada Lovelace</td><td>Analyst</td></tr></tbody>
    </table>`)

    bind(root)

    expect(labels(root)).toEqual(['Name', 'Name', 'Role', 'Name', 'Role'])
  })

  it('reads a leading row of th cells as the header when the table has no thead', () => {
    const root = mount(`<table><tbody>
      <tr><th>Client</th><th>Status</th></tr>
      <tr><td>Example studio</td><td>Active</td></tr>
    </tbody></table>`)

    bind(root)

    expect(roles(root, 'th')).toEqual(['columnheader', 'columnheader'])
    expect(labels(root)).toEqual(['Client', 'Status'])
  })

  it('reads visible header text only and collapses its whitespace', () => {
    const root = mount(`<table>
      <thead><tr>
        <th>  Due
          date <span aria-hidden="true">sort icon</span><span hidden>(hidden)</span></th>
        <th><span class="ui-sr-only">Status</span></th>
        <th>Owner <svg viewBox="0 0 8 8"><title>sortable</title><desc>Arrow</desc><path d="M0 0h8" /></svg></th>
      </tr></thead>
      <tbody><tr><td>Today</td><td>Active</td><td>Ana</td></tr></tbody>
    </table>`)

    bind(root)

    expect(labels(root)).toEqual(['Due date', 'Status', 'Owner'])
  })

  it('keeps hand-written labels, authored data-label and roles, and skips actions cells and detail rows', () => {
    const root = mount(`<table>
      <thead><tr><th>Client</th><th>Status</th><th>Total</th><th><span class="ui-sr-only">Actions</span></th></tr></thead>
      <tbody>
        <tr role="presentation">
          <td><span class="ui-table__label" aria-hidden="true">Client</span>Example studio</td>
          <td data-label="Estado" role="gridcell">Active</td>
          <td>COP 25,000</td>
          <td class="ui-table__cell--actions"><button type="button">Open</button></td>
        </tr>
        <tr data-ui-datatable-detail><td class="ui-table__cell--wide" colspan="4">Notes</td></tr>
      </tbody>
    </table>`)

    bind(root)

    const [handWritten, authored, total, actions] = [...root.querySelectorAll('tbody tr:first-child td')]

    expect(handWritten?.hasAttribute('data-label')).toBe(false)
    expect(handWritten?.querySelectorAll('.ui-table__label')).toHaveLength(1)
    expect(authored?.getAttribute('data-label')).toBe('Estado')
    expect(authored?.getAttribute('role')).toBe('gridcell')
    expect(total?.getAttribute('data-label')).toBe('Total')
    expect(actions?.hasAttribute('data-label')).toBe(false)
    expect(actions?.getAttribute('role')).toBe('cell')
    expect(query(root, 'tbody tr').getAttribute('role')).toBe('presentation')
    expect(query(root, '[data-ui-datatable-detail] td').hasAttribute('data-label')).toBe(false)
    expect(query(root, '[data-ui-datatable-detail]').getAttribute('role')).toBe('row')
  })

  it('lets a table with an authored role own the semantics of every part but still labels cells', () => {
    const root = mount(invoices)

    query(root, 'table').setAttribute('role', 'grid')

    bind(root)

    expect(query(root, 'table').getAttribute('role')).toBe('grid')
    expect(root.querySelectorAll('[role]:not(table)')).toHaveLength(0)
    expect(labels(root)).toEqual(['Client', 'Total', 'Client', 'Total'])
  })

  it('leaves tables nested inside cells to their own wrapper', () => {
    const root = mount(`<table>
      <thead><tr><th>Client</th><th>Lines</th></tr></thead>
      <tbody><tr><td>Example studio</td><td>
        <table><thead><tr><th>Item</th></tr></thead><tbody><tr><td>Design</td></tr></tbody></table>
      </td></tr></tbody>
    </table>`)

    bind(root)

    const nested = query(root, 'td table')

    expect(nested.hasAttribute('role')).toBe(false)
    expect(query(nested, 'td').hasAttribute('data-label')).toBe(false)
    expect(query(root, 'tbody > tr > td:last-child').getAttribute('data-label')).toBe('Lines')
  })

  it('is idempotent: a second binding shares the first and the last cleanup restores the markup', () => {
    const root = mount(invoices)
    const before = root.innerHTML
    const first = bind(root)
    const once = root.innerHTML
    const second = bind(root)

    expect(root.innerHTML).toBe(once)

    first()
    first()

    expect(root.innerHTML).toBe(once)

    second()

    expect(root.innerHTML).toBe(before)
  })

  it('labels added rows, follows header changes, and keeps a label the author took over', async () => {
    const root = mount(invoices)

    bind(root)

    const body = query(root, 'tbody')
    const row = document.createElement('tr')

    row.innerHTML = '<th scope="row">INV-3</th><td>South labs</td><td>COP 1,000</td>'
    body.append(row)

    await flush()

    expect(row.getAttribute('role')).toBe('row')
    expect(labels(row, 'td')).toEqual(['Client', 'Total'])

    const authored = query(row, 'td')

    authored.setAttribute('data-label', 'Customer')
    query(root, 'thead th:nth-child(2)').textContent = 'Account'

    await flush()

    expect(labels(root)).toEqual(['Account', 'Total', 'Account', 'Total', 'Customer', 'Total'])

    query(root, 'thead th:nth-child(3)').append(document.createTextNode(' due'))

    await flush()

    expect(labels(root, 'tbody tr:first-child td')).toEqual(['Account', 'Total due'])
  })

  it('keeps labels when a framework rewrites cell text, and adds one when a hand-written label is removed', async () => {
    const root = mount(`<table>
      <thead><tr><th>Client</th><th>Total</th></tr></thead>
      <tbody><tr><td>Example studio</td><td><span class="ui-table__label" aria-hidden="true">Total</span>COP 1</td></tr></tbody>
    </table>`)

    bind(root)

    const [client, total] = [...root.querySelectorAll('tbody td')]

    if (!client || !total) throw new Error('Expected two cells')

    client.textContent = 'North works'
    total.textContent = 'COP 2'

    await flush()

    expect(client.getAttribute('data-label')).toBe('Client')
    expect(total.getAttribute('data-label')).toBe('Total')
  })

  it('skips state class toggles and syncs when a class that changes a label toggles', async () => {
    const root = mount(invoices)

    bind(root)

    // Each pass starts by finding the wrapper's tables, so this call count is the pass count.
    const passes = vi.spyOn(root, 'querySelectorAll')
    const row = query(root, 'tbody tr')
    const cell = query(root, 'tbody td:last-child')

    row.classList.add('is-selected')
    cell.classList.add('is-hovered')
    query(root, 'thead th').classList.add('is-sorted')

    await flush()

    expect(passes).not.toHaveBeenCalled()

    cell.classList.add('ui-table__cell--actions')

    await flush()

    expect(passes).toHaveBeenCalledTimes(1)
    expect(cell.hasAttribute('data-label')).toBe(false)

    cell.classList.remove('ui-table__cell--actions')

    await flush()

    expect(passes).toHaveBeenCalledTimes(2)
    expect(cell.getAttribute('data-label')).toBe('Total')
  })

  it('restores roles it wrote when the author removes them and releases rows that leave the table', async () => {
    const root = mount(invoices)

    bind(root)

    const cell = query(root, 'tbody td')
    const row = query(root, 'tbody tr')

    cell.removeAttribute('role')

    await flush()

    expect(cell.getAttribute('role')).toBe('cell')

    row.remove()

    await flush()

    expect(row.hasAttribute('role')).toBe(false)
    expect(query(row, 'td').hasAttribute('data-label')).toBe(false)
  })

  it('disconnects on cleanup and leaves authored attributes in place', async () => {
    const root = mount(invoices)
    const authored = query(root, 'tbody td')

    authored.setAttribute('data-label', 'Customer')

    const cleanup = bind(root)

    cleanup()

    expect(root.querySelectorAll('[role]')).toHaveLength(0)
    expect(labels(root)).toEqual(['Customer', null, null, null])

    const row = document.createElement('tr')

    row.innerHTML = '<td>Late</td><td>COP 1</td>'
    query(root, 'tbody').append(row)

    await flush()

    expect(row.hasAttribute('role')).toBe(false)
    expect(labels(row, 'td')).toEqual([null, null])
  })

  it('binds a table rendered after the wrapper', async () => {
    const root = mount('')

    bind(root)

    root.innerHTML = invoices

    await flush()

    expect(query(root, 'table').getAttribute('role')).toBe('table')
    expect(labels(root)).toEqual(['Client', 'Total', 'Client', 'Total'])
  })

  it('bounds the column grid for oversized spans and keeps long header text linear', () => {
    const header = `<th>Name${' '.repeat(100_000)}value</th>`
    const wide = Array.from({ length: 2_000 }, () => '<td colspan="1000">x</td>').join('')
    const root = mount(
      `<table><thead><tr>${header}<th colspan="65534">Rest</th></tr></thead><tbody><tr><td>a</td>${wide}</tr></tbody></table>`
    )

    bind(root)

    const cells = [...root.querySelectorAll('tbody td')]

    expect(cells[0]?.getAttribute('data-label')).toBe('Name value')
    expect(cells[1]?.getAttribute('data-label')).toBe('Rest')
    // The grid ends at 1000 columns: the second wide cell starts past it and gets no label.
    expect(cells[2]?.hasAttribute('data-label')).toBe(false)
  })
})
