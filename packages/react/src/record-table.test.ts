// @vitest-environment jsdom
import { act, createElement, type ReactNode, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { Table, type TableProps } from './components.js'

interface InvoiceOptions {
  client?: string
  /** Writes the Total cell's label by hand, as the earlier records contract required. */
  labelTotal?: boolean
  strict?: boolean
}

let container: HTMLDivElement
let root: Root

const invoices = ({ client = 'Example studio', labelTotal = false }: InvoiceOptions = {}): ReactNode =>
  createElement(
    'table',
    {},
    createElement('caption', {}, 'Invoices'),
    createElement(
      'thead',
      {},
      createElement(
        'tr',
        {},
        createElement('th', { scope: 'col' }, 'Client'),
        createElement('th', { scope: 'col' }, 'Total'),
        createElement('th', { scope: 'col' }, createElement('span', { className: 'ui-sr-only' }, 'Actions'))
      )
    ),
    createElement(
      'tbody',
      {},
      createElement(
        'tr',
        {},
        createElement('td', {}, client),
        createElement(
          'td',
          {},
          labelTotal && createElement('span', { 'aria-hidden': 'true', className: 'ui-table__label' }, 'Total'),
          'COP 25,000'
        ),
        createElement(
          'td',
          { className: 'ui-table__cell--actions' },
          createElement('button', { type: 'button' }, 'Open')
        )
      )
    )
  )

const render = (props: TableProps, options: InvoiceOptions = {}) =>
  act(async () => {
    await Promise.resolve()

    const table = createElement(Table, props, invoices(options))

    root.render(options.strict ? createElement(StrictMode, {}, table) : table)
  })

const element = (selector: string): HTMLElement => {
  const value = container.querySelector(selector)

  if (!(value instanceof HTMLElement)) throw new Error(`Missing ${selector}`)

  return value
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

describe('record table layout', () => {
  it('retains the scroll layout by default', () => {
    expect(renderToStaticMarkup(createElement(Table))).not.toContain('ui-table-wrap--records')
  })

  it('composes the opt-in record layout with glass, naming, and semantic children', () => {
    const markup = renderToStaticMarkup(
      createElement(
        Table,
        {
          'aria-label': 'Collections',
          glass: 'subtle',
          layout: 'records',
          role: 'region',
          tabIndex: 0
        },
        createElement('table', { role: 'table' }, createElement('caption', {}, 'Upcoming collections'))
      )
    )
    expect(markup).toContain('ui-table-wrap--records')
    expect(markup).toContain('ui-glass-subtle')
    expect(markup).toContain('aria-label="Collections"')
    expect(markup).toContain('<table role="table"><caption>Upcoming collections</caption>')
    expect(markup).not.toContain('layout=')
  })

  it('leaves server markup unchanged, so hydration sees the authored table', () => {
    const markup = renderToStaticMarkup(createElement(Table, { layout: 'records' }, invoices()))

    expect(markup).not.toContain('role=')
    expect(markup).not.toContain('data-label')
  })

  it('applies table roles and column labels to a records table once it mounts', async () => {
    await render({ layout: 'records' })

    expect(element('table').getAttribute('role')).toBe('table')
    expect(element('thead').getAttribute('role')).toBe('rowgroup')
    expect(element('tbody tr').getAttribute('role')).toBe('row')
    expect(element('thead th').getAttribute('role')).toBe('columnheader')
    expect(element('tbody td').getAttribute('role')).toBe('cell')
    expect(element('tbody td').getAttribute('data-label')).toBe('Client')
    expect(element('tbody td:nth-child(2)').getAttribute('data-label')).toBe('Total')
    expect(element('.ui-table__cell--actions').hasAttribute('data-label')).toBe(false)
    expect(element('tbody td').childElementCount).toBe(0)
  })

  it('keeps hand-written labels, and keeps generated ones when React rewrites a cell value', async () => {
    await render({ layout: 'records' }, { labelTotal: true })

    expect(element('tbody td:nth-child(2)').hasAttribute('data-label')).toBe(false)

    await render({ layout: 'records' }, { client: 'North works', labelTotal: true })

    expect(element('tbody td').textContent).toBe('North works')
    expect(element('tbody td').getAttribute('data-label')).toBe('Client')
    expect(element('tbody td:nth-child(2) .ui-table__label').textContent).toBe('Total')
  })

  it('leaves the scroll layout alone and removes what it wrote when the layout changes back', async () => {
    await render({ layout: 'scroll' })

    expect(container.querySelectorAll('[role], [data-label]')).toHaveLength(0)

    await render({ layout: 'records' })

    expect(container.querySelectorAll('[data-label]')).toHaveLength(2)

    await render({ layout: 'scroll' })

    expect(container.querySelectorAll('[role], [data-label]')).toHaveLength(0)
    expect(element('.ui-table-wrap').classList.contains('ui-table-wrap--records')).toBe(false)
  })

  it('binds under StrictMode and cleans up on unmount', async () => {
    await render({ layout: 'records' }, { strict: true })

    const cell = element('tbody td')

    expect(cell.getAttribute('data-label')).toBe('Client')

    act(() => {
      root.unmount()
    })

    expect(cell.hasAttribute('data-label')).toBe(false)
    expect(cell.hasAttribute('role')).toBe(false)

    root = createRoot(container)
  })
})
