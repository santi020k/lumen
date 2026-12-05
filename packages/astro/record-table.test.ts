// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, describe, expect, test as it } from 'vitest'

import { cleanupRecordTables, initRecordTables } from './runtime/features/record-table.js'
import { runtimeFeatures } from './runtime/features.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors Table.astro with layout="records": the wrapper carries the runtime hook, the table is authored.
const renderedTable = (attributes = ''): string => `
<div class="ui-table-wrap ui-table-wrap--records" data-slot="table" data-ui-record-table ${attributes}>
  <table>
    <caption>Invoices</caption>
    <thead><tr><th scope="col">Client</th><th scope="col">Total</th></tr></thead>
    <tbody><tr><td>Example studio</td><td>COP 25,000</td></tr></tbody>
  </table>
</div>`

const mount = (markup: string): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = markup
  document.body.append(host)

  return host
}

const labels = (scope: ParentNode): (string | null)[] =>
  [...scope.querySelectorAll('tbody td')].map(cell => cell.getAttribute('data-label'))

afterEach(() => {
  cleanupRecordTables()

  document.body.replaceChildren()
})

describe('Table records source contract', () => {
  it('marks only the records layout for the runtime', async () => {
    const source = await read('./components/Table.astro')

    expect(source).toContain("data-ui-record-table={layout === 'records' || undefined}")
    expect(source).toContain("layout === 'records' && 'ui-table-wrap--records'")
  })

  it('registers the records runtime feature for that hook', () => {
    expect(runtimeFeatures.find(feature => feature.name === 'record-table')?.selector).toBe('[data-ui-record-table]')
  })
})

describe('Table records runtime', () => {
  it('applies table roles and column labels to records wrappers in scope', () => {
    const host = mount(renderedTable())

    initRecordTables(document)

    expect(host.querySelector('table')?.getAttribute('role')).toBe('table')
    expect(host.querySelector('thead th')?.getAttribute('role')).toBe('columnheader')
    expect(host.querySelector('tbody td')?.getAttribute('role')).toBe('cell')
    expect(labels(host)).toEqual(['Client', 'Total'])
  })

  it('binds each wrapper once across repeated initialization', () => {
    const host = mount(renderedTable())

    initRecordTables(document)

    const once = host.innerHTML

    initRecordTables(document)
    initRecordTables(host)

    expect(host.innerHTML).toBe(once)
  })

  it('leaves wrappers owned by another framework alone', () => {
    const host = mount(`<div data-ui-owner="react">${renderedTable()}</div>`)

    initRecordTables(document)

    expect(host.querySelector('[role]')).toBeNull()
    expect(labels(host)).toEqual([null, null])
  })

  it('removes what it wrote on cleanup and releases wrappers that left the page', () => {
    const first = mount(renderedTable('id="first"'))
    const second = mount(renderedTable('id="second"'))

    initRecordTables(document)

    first.remove()

    initRecordTables(document)

    expect(first.querySelector('[role]')).toBeNull()
    expect(labels(first)).toEqual([null, null])
    expect(labels(second)).toEqual(['Client', 'Total'])

    cleanupRecordTables()

    expect(second.querySelector('[role]')).toBeNull()
    expect(labels(second)).toEqual([null, null])
  })
})
