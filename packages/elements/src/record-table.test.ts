// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, test } from 'vitest'

import { defineLumenElements, LumenDataTableElement } from './define.js'

beforeAll(() => {
  defineLumenElements()
})
afterEach(() => {
  document.body.replaceChildren()
})

describe('record table layout', () => {
  it('switches layout without replacing semantic table content', () => {
    const wrapper = document.createElement('lumen-table')
    const table = document.createElement('table')
    wrapper.append(table)
    document.body.append(wrapper)
    expect(wrapper.classList.contains('ui-table-wrap--records')).toBe(false)
    wrapper.setAttribute('layout', 'records')
    expect(wrapper.classList.contains('ui-table-wrap--records')).toBe(true)
    expect(wrapper.querySelector('table')).toBe(table)
    wrapper.setAttribute('layout', 'scroll')
    expect(wrapper.classList.contains('ui-table-wrap--records')).toBe(false)
    expect(wrapper.querySelector('table')).toBe(table)
  })
})

test('preserves the public numeric cell contract with native semantics in either direction', () => {
  for (const direction of ['ltr', 'rtl']) {
    const wrapper = document.createElement('lumen-table')

    wrapper.dir = direction
    wrapper.innerHTML =
      '<table><thead><tr><th scope="col" data-numeric="true">Amount</th></tr></thead><tbody><tr><td data-numeric="true">20</td></tr></tbody></table>'
    document.body.append(wrapper)
    wrapper.setAttribute('layout', 'records')
    expect(wrapper.querySelector('th')?.getAttribute('scope')).toBe('col')
    expect(wrapper.querySelector('td')?.getAttribute('data-numeric')).toBe('true')
    expect(wrapper.getAttribute('dir')).toBe(direction)
  }
})

test('data-driven records retain semantic roles, numeric alignment, sorting and selection after updates', () => {
  const element = new LumenDataTableElement()
  element.setAttribute('layout', 'records')
  element.setAttribute('selectable', '')
  element.columns = [
    { key: 'name', label: 'Name' },
    { key: 'amount', label: 'Amount', numeric: true, sortable: true, sort: 'number' }
  ]
  element.rows = [
    { id: 'a', name: 'Alpha', amount: { label: '$20', sortValue: 20 } },
    { id: 'b', name: 'Beta', amount: { label: '$5', sortValue: 5 } }
  ]
  document.body.append(element)
  expect(element.querySelector('table')?.getAttribute('role')).toBe('table')
  expect(element.querySelectorAll('tbody [role="row"]')).toHaveLength(2)
  expect(element.querySelectorAll('.ui-table__label')).toHaveLength(4)
  expect(element.querySelector('[data-ui-datatable-sort-key="amount"]')?.getAttribute('data-numeric')).toBe('true')
  element.querySelector<HTMLInputElement>('[data-value="a"] input')?.click()
  element.querySelector<HTMLButtonElement>('[data-ui-datatable-sort-key="amount"] button')?.click()
  expect([...element.querySelectorAll('tbody tr')].map(row => row.getAttribute('data-value'))).toEqual(['b', 'a'])
  element.rows = [...element.rows, { id: 'c', name: 'Gamma', amount: 10 }]
  expect([...element.querySelectorAll('tbody tr')].map(row => row.getAttribute('data-value'))).toEqual(['b', 'c', 'a'])
  expect(element.querySelector<HTMLInputElement>('[data-value="a"] input')?.checked).toBe(true)
  element.setAttribute('layout', 'scroll')
  expect(element.querySelectorAll('.ui-table__label')).toHaveLength(0)
  expect(element.querySelectorAll('tbody tr')).toHaveLength(3)
})

test('JSON records render supplied strings as text and invalid arrays fail closed', () => {
  const element = new LumenDataTableElement()
  element.setAttribute('columns', '[{"key":"name","label":"<script>"}]')
  element.setAttribute('rows', '[{"id":"a","name":"<img src=x onerror=alert(1)>"}]')
  document.body.append(element)
  expect(element.querySelector('img, script')).toBeNull()
  expect(element.querySelector('tbody')?.textContent).toContain('<img')
  element.setAttribute('rows', '[{"name":{"label":[]}}]')
  expect(element.querySelectorAll('tbody tr[data-ui-datatable-row]')).toHaveLength(0)
  expect(element.querySelector('tbody .ui-table__empty')?.textContent).toBe('No records')
  element.setAttribute('columns', '[{"key":"name"},{"key":"name"}]')
  expect(element.querySelectorAll('th')).toHaveLength(0)
  expect(element.querySelectorAll('tbody tr')).toHaveLength(0)
  element.setAttribute('columns', '[{"key":"name","record":"heading"}]')
  expect(element.querySelectorAll('th')).toHaveLength(0)
})
