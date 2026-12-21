import { expect, test } from 'vitest'
import { rehypeLumen } from './markdown.js'

const fence = (value: string, meta = '') => ({
  type: 'element',
  tagName: 'pre',
  children: [
    {
      type: 'element',
      tagName: 'code',
      data: { meta },
      properties: { className: ['language-ts'] },
      children: [{ type: 'text', value }]
    }
  ]
})

test('keeps highlighted code and turns adjacent labeled fences into one tabs controller', () => {
  const first = fence('<script>', 'tab="TypeScript"')
  const tree = {
    type: 'root',
    children: [first, { type: 'text', value: '\n' }, fence('console.log(1)', 'tab="JavaScript"')]
  }
  const apply = rehypeLumen()
  apply(tree)
  expect(tree.children).toHaveLength(1)
  expect(tree.children[0]).toMatchObject({ properties: { dataUiTabs: '' } })
  const once = JSON.stringify(tree)
  expect(once).toContain('dataUiCodeCopy')
  expect(once).toContain('TypeScript')
  expect(once).toContain('<script>')
  expect(once).not.toContain('"raw"')
  apply(tree)
  expect(JSON.stringify(tree)).toBe(once)
})

test('preserves normal quotes and table nodes and styles inline code', () => {
  const table = { type: 'element', tagName: 'table', children: [] }
  const quote = (value: string) => ({
    type: 'element',
    tagName: 'blockquote',
    children: [{ type: 'element', tagName: 'p', children: [{ type: 'text', value }] }]
  })
  const ordinary = quote('Hello')
  const tree = {
    type: 'root',
    children: [table, quote('[!TIP]\nRead this'), ordinary, { type: 'element', tagName: 'code', children: [] }]
  }
  rehypeLumen()(tree)
  expect(tree.children[0]).toMatchObject({ properties: { className: ['ui-table-wrap'] }, children: [table] })
  expect(tree.children[1]).toMatchObject({ tagName: 'aside', properties: { dataCallout: 'tip' } })
  expect(ordinary.tagName).toBe('blockquote')
  expect(tree.children[3]).toMatchObject({ properties: { className: ['ui-code', 'ui-code--inline'] } })
})

test('handles a long incomplete tab label and makes package manager tabs opt in', () => {
  const tree = {
    type: 'root',
    children: [fence('npm add example', `tab="${'a'.repeat(100000)}`), fence('pnpm add example')]
  }
  rehypeLumen({ packageManagers: true, copy: false })(tree)
  expect(tree.children).toHaveLength(1)
  expect(JSON.stringify(tree)).not.toContain('dataUiCodeCopy')
})
