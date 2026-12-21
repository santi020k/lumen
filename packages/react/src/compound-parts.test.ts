import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import { IconButton, TableBody, TableHeader, TableRow, TabsContent, TabsPanel } from './index.js'

test('the tab content alias shares the panel contract', () => {
  expect(TabsContent).toBe(TabsPanel)
})

test('table parts keep native attributes and structure', () => {
  const markup = renderToStaticMarkup(
    createElement(
      'table',
      null,
      createElement(TableHeader, null, createElement(TableRow, null, createElement('th', { scope: 'col' }, 'Name'))),
      createElement(TableBody, null, createElement(TableRow, { id: 'entry' }, createElement('td', null, 'Ada')))
    )
  )
  expect(markup).toBe(
    '<table><thead><tr><th scope="col">Name</th></tr></thead><tbody><tr id="entry"><td>Ada</td></tr></tbody></table>'
  )
})

test('the named icon action uses Button sizing and rejects blank labels', () => {
  const button = (label: string) => renderToStaticMarkup(createElement(IconButton, { 'aria-label': label }))
  expect(button('Save')).toContain('ui-button--icon')
  expect(button('Save')).toContain('aria-label="Save"')
  expect(() => button('  ')).toThrow('aria-label')
})
