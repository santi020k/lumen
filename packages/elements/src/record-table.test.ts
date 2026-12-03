// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, test } from 'vitest'

import { defineLumenElements } from './define.js'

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
