// @vitest-environment jsdom
import { afterEach, describe, expect, test as it } from 'vitest'

import { defineLumenChartElements, LumenScatterChartElement } from './chart-elements.js'
import { defineLumenElements } from './index.js'

defineLumenElements()
defineLumenChartElements()
afterEach(() => {
  document.body.replaceChildren()
})

describe('dashboard adapter contracts', () => {
  it('requests server sorting without changing row order', () => {
    document.body.innerHTML = `<lumen-data-table sort-mode="manual"><table>
      <thead><tr><th data-ui-datatable-sortable="true" data-ui-datatable-sort-key="name">Name</th></tr></thead>
      <tbody><tr><td>Beta</td></tr><tr><td>Alpha</td></tr></tbody>
    </table></lumen-data-table>`
    const root = document.querySelector('lumen-data-table')
    const events: unknown[] = []

    root?.addEventListener('ui:data-table-sort-change', event => {
      if (event instanceof CustomEvent) {
        const detail: unknown = event.detail

        events.push(detail)
      }
    })
    document.querySelector<HTMLButtonElement>('th button')?.click()
    expect([...document.querySelectorAll('tbody tr')].map(row => row.textContent)).toEqual(['Beta', 'Alpha'])
    expect(events).toEqual([
      { key: 'name', columnIndex: 0, direction: 'ascending', sorting: [{ key: 'name', direction: 'ascending' }] }
    ])
    expect(document.querySelector('th')?.getAttribute('aria-sort')).toBe('ascending')
  })
  it('advances an authored sort state without relying on stale root metadata', () => {
    document.body.innerHTML = `<lumen-data-table sort-mode="manual"><table>
      <thead><tr><th aria-sort="ascending" data-ui-datatable-sortable="true">Name</th></tr></thead>
      <tbody><tr><td>Alpha</td></tr><tr><td>Beta</td></tr></tbody>
    </table></lumen-data-table>`
    document.querySelector<HTMLButtonElement>('th button')?.click()
    expect(document.querySelector('th')?.getAttribute('aria-sort')).toBe('descending')
    expect([...document.querySelectorAll('tbody tr')].map(row => row.textContent)).toEqual(['Alpha', 'Beta'])
  })
  it('uses log geometry with independent accessible value labels and references', () => {
    const chart = new LumenScatterChartElement()

    chart.setAttribute('x-scale', 'log')
    chart.setAttribute('x-min', '1')
    chart.setAttribute('x-max', '100')
    chart.categoryFormatter = value => `Reach ${value}`
    chart.valueFormatter = value => `${value}%`
    chart.references = [{ id: 'reach', label: 'Reach threshold', x: 10 }]
    chart.series = [{ id: 'growth', label: 'Growth', data: [{ x: 10, y: 5 }] }]
    document.body.append(chart)
    const plot = chart.querySelector('clipPath rect')
    const left = Number(plot?.getAttribute('x'))
    const right = left + Number(plot?.getAttribute('width'))
    const midpoint = String((left + right) / 2)
    // The left gutter sizes itself to the formatted value labels; the right edge stays at 640 - 24.
    expect(right).toBe(616)
    // Log 10 sits midway between 1 and 100 on the plot frame.
    expect(chart.querySelector('circle')?.getAttribute('cx')).toBe(midpoint)
    expect(chart.querySelector('tbody th')?.textContent).toBe('Reach 10')
    expect(chart.querySelector('tbody td:nth-child(3)')?.textContent).toBe('5%')
    expect(chart.querySelector('.ui-scatter-chart__reference-labels')?.textContent).toBe('Reach threshold')
    expect(chart.querySelector('line')?.getAttribute('x1')).toBe(midpoint)
  })
})

const expandableTable = (attributes = '') => `<lumen-data-table layout="records" ${attributes}><table>
  <thead><tr><th data-ui-datatable-sortable="true">Invoice</th><th>Actions</th></tr></thead>
  <tbody>
    <tr data-value="1043"><td><button data-ui-datatable-expand aria-expanded="false" aria-controls="d-1043"
      aria-label="Expand record: Invoice 1043" data-ui-datatable-expand-label="Expand record: Invoice 1043"
      data-ui-datatable-collapse-label="Collapse record: Invoice 1043" hidden>+</button>Invoice 1043</td>
      <td><lumen-dropdown-menu><button data-ui-trigger aria-label="Actions for Invoice 1043">Actions</button>
        <div role="menu"><button role="menuitem">Open</button></div></lumen-dropdown-menu></td></tr>
    <tr data-ui-datatable-detail><td colspan="2"><section id="d-1043">Late</section></td></tr>
    <tr data-value="1042"><td><button data-ui-datatable-expand aria-expanded="false" aria-controls="d-1042" hidden>+</button>Invoice 1042</td><td></td></tr>
    <tr data-ui-datatable-detail><td colspan="2"><section id="d-1042">Paid</section></td></tr>
  </tbody>
</table></lumen-data-table>`

const tableRows = () =>
  [...document.querySelectorAll<HTMLTableRowElement>('tbody > tr')].map(
    row => row.dataset.value ?? `detail:${row.textContent.trim()}`
  )
const required = <T extends Element>(value: T | null): T => {
  if (!value) throw new Error('Missing data table fixture element')

  return value
}
const detailHidden = (id: string) => required(required(document.getElementById(id)).closest('tr')).hidden

describe('expandable data table records', () => {
  it('applies the records layout and enhances named disclosures', () => {
    document.body.innerHTML = expandableTable()
    const root = required(document.querySelector('lumen-data-table'))
    const toggle = required(document.querySelector<HTMLButtonElement>('[data-value="1043"] [data-ui-datatable-expand]'))
    const events: unknown[] = []

    root.addEventListener('ui:data-table-expansion-change', event => {
      if (event instanceof CustomEvent) {
        const detail: unknown = event.detail

        events.push(detail)
      }
    })
    expect(root.classList.contains('ui-table-wrap--records')).toBe(true)
    expect(toggle.hidden).toBe(false)
    expect(detailHidden('d-1043')).toBe(true)
    toggle.click()
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(toggle.getAttribute('aria-label')).toBe('Collapse record: Invoice 1043')
    expect(detailHidden('d-1043')).toBe(false)
    expect(events).toEqual([{ value: '1043', expanded: true, values: ['1043'] }])
  })

  it('sorts records with their details and keeps row actions independent', () => {
    document.body.innerHTML = expandableTable()
    document.querySelector<HTMLButtonElement>('th button')?.click()
    expect(tableRows()).toEqual(['1042', 'detail:Paid', '1043', 'detail:Late'])

    const trigger = document.querySelector<HTMLButtonElement>('[aria-label="Actions for Invoice 1043"]')

    trigger?.click()
    expect(
      document.querySelector('[data-value="1043"] [data-ui-datatable-expand]')?.getAttribute('aria-expanded')
    ).toBe('false')
  })

  it('widens details once for the selection column across reconnection', () => {
    document.body.innerHTML = expandableTable('selectable')
    const root = document.querySelector('lumen-data-table')

    if (!root) throw new Error('Missing table')

    root.remove()
    document.body.append(root)
    expect(document.querySelectorAll('[data-ui-datatable-row-select]')).toHaveLength(2)
    expect(
      [...document.querySelectorAll<HTMLTableRowElement>('[data-ui-datatable-detail]')].map(
        row => row.cells[0]?.colSpan
      )
    ).toEqual([3, 3])
    document.querySelector<HTMLButtonElement>('[data-value="1042"] [data-ui-datatable-expand]')?.click()
    expect(detailHidden('d-1042')).toBe(false)
    expect(document.querySelectorAll('[data-value="1042"] [data-ui-datatable-expand]')).toHaveLength(1)
  })

  it('names row checkboxes after the record and keeps selection off aria-selected', () => {
    document.body.innerHTML = expandableTable('selectable').replace(
      '<tr data-value="1043">',
      '<tr data-value="1043" data-ui-datatable-row-label="Invoice 1043" aria-selected="true">'
    )
    const first = required(
      document.querySelector<HTMLInputElement>('[data-value="1043"] [data-ui-datatable-row-select]')
    )
    const second = required(
      document.querySelector<HTMLInputElement>('[data-value="1042"] [data-ui-datatable-row-select]')
    )
    const row = required(document.querySelector<HTMLTableRowElement>('[data-value="1043"]'))

    expect(first.getAttribute('aria-label')).toBe('Select row: Invoice 1043')
    expect(second.getAttribute('aria-label')).toBe('Select row 2')
    expect(first.checked).toBe(true)
    expect(row.dataset.state).toBe('selected')
    expect(document.querySelectorAll('tbody tr[aria-selected]')).toHaveLength(0)
    second.click()
    expect(document.querySelectorAll('tbody tr[aria-selected]')).toHaveLength(0)
    expect(document.querySelectorAll('tbody tr[data-state="selected"]')).toHaveLength(2)
  })
})
