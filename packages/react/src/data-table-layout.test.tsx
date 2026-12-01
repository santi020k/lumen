// @vitest-environment jsdom
import { act, useLayoutEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { DataTableLayoutControls } from './data-table-layout.js'
import {
  type DataTableLayoutOptions,
  parseDataTableLayoutState,
  useDataTableLayout
} from './data-table-layout-state.js'

let root: Root
let container: HTMLDivElement
let layout: ReturnType<typeof useDataTableLayout> | undefined
const get = () => {
  if (!layout) throw new Error('Missing layout')
  return layout
}
const defaultKeys = ['a', 'b', 'c']
const View = ({ options, keys = defaultKeys }: { options?: DataTableLayoutOptions; keys?: string[] }) => {
  const result = useDataTableLayout(keys, options)
  useLayoutEffect(() => {
    layout = result
  })
  return <DataTableLayoutControls columns={keys.map(key => ({ key, label: key }))} layout={result} />
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  container.remove()
  layout = undefined
  vi.unstubAllGlobals()
})

test('column controls reorder and size columns while sticky offsets follow visible logical edges', async () => {
  await act(async () => {
    await Promise.resolve()
    root.render(<View />)
  })
  await act(async () => {
    await Promise.resolve()
    container.querySelector<HTMLButtonElement>('[aria-label="b: Move earlier"]')?.click()
  })
  expect(get().columnKeys).toEqual(['b', 'a', 'c'])
  await act(async () => {
    await Promise.resolve()
    get().resize('b', 250)
    get().pin('b', 'start')
  })
  // Each controlled operation is a distinct user event, matching normal React state commits.
  await act(async () => {
    await Promise.resolve()
    get().resize('b', 250)
  })
  await act(async () => {
    await Promise.resolve()
    get().pin('a', 'start')
  })
  expect(get().style('a').insetInlineStart).toBe(250)
  expect(get().style('a').background).toBe('hsl(var(--surface))')
  await act(async () => {
    await Promise.resolve()
    root.render(<View keys={['a', 'c']} />)
  })
  expect(get().style('a').insetInlineStart).toBe(0)
})

test('controlled preferences request changes and reject malformed saved input', async () => {
  const state = { order: [], widths: {}, pinned: {} }
  const onChange = vi.fn()
  await act(async () => {
    await Promise.resolve()
    root.render(<View options={{ state, onChange }} />)
  })
  await act(async () => {
    await Promise.resolve()
    get().resize('a', 300)
  })
  expect(get().style('a').width).toBe(180)
  expect(onChange).toHaveBeenLastCalledWith({ ...state, widths: { a: 300 } })
  expect(() => parseDataTableLayoutState({ ...state, widths: { a: Number.POSITIVE_INFINITY } })).toThrow()
  expect(() => parseDataTableLayoutState({ ...state, order: ['a', 'a'] })).toThrow()
  expect(() => parseDataTableLayoutState({ ...state, pinned: { a: 'left' } })).toThrow()
})
