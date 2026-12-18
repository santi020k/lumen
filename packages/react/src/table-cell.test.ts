import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { TableCell } from './index.js'
import { TableCell as ServerTableCell } from './server.js'

const render = (props: Parameters<typeof TableCell>[0]): string => renderToStaticMarkup(createElement(TableCell, props))

describe('TableCell', () => {
  it('renders a body cell with its record slot, numeric marker and label', () => {
    expect(render({ children: '$1,240.00', label: 'Amount', numeric: true, record: 'trailing' })).toBe(
      '<td class="ui-table__cell--trailing" data-numeric="true" data-slot="table-cell">' +
        '<span aria-hidden="true" class="ui-table__label">Amount</span>$1,240.00</td>'
    )
  })

  it('renders a column header that keeps only the title and secondary markers', () => {
    expect(render({ children: 'Customer', header: true, record: 'title' })).toBe(
      '<th class="ui-table__cell--title" data-slot="table-cell" scope="col">Customer</th>'
    )
    expect(render({ children: 'Actions', header: true, label: 'Ignored', record: 'actions' })).toBe(
      '<th data-slot="table-cell" scope="col">Actions</th>'
    )
    expect(render({ children: 'Plan', header: true, scope: 'row', secondary: true })).toBe(
      '<th class="ui-table__cell--secondary" data-slot="table-cell" scope="row">Plan</th>'
    )
  })

  it('gives a row header the body classes of its row', () => {
    expect(render({ children: 'Order 1042', header: true, record: 'wide', scope: 'row' })).toBe(
      '<th class="ui-table__cell--wide" data-slot="table-cell" scope="row">Order 1042</th>'
    )
  })

  it('keeps consumer classes and attributes', () => {
    expect(render({ className: 'invoice-cell', colSpan: 2, record: 'wide' })).toBe(
      '<td class="ui-table__cell--wide invoice-cell" data-slot="table-cell" colspan="2"></td>'
    )
  })

  it('is the same component from the client and server entries', () => {
    expect(ServerTableCell).toBe(TableCell)
  })
})
