// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'

import { WorkspacePanels } from '../templates/react/workspace-panels/src/lumen/workspace-panels.js'

const props = {
  primaryTitle: 'Tasks',
  secondaryTitle: 'Details',
  primary: 'One task',
  secondary: createElement('input', { 'aria-label': 'Note' }),
  labels: { hide: 'Hide details', show: 'Show details', resize: 'Resize tasks', reset: 'Reset' },
  storageKey: 'example-layout'
}

afterEach(() => {
  localStorage.removeItem(props.storageKey)
  vi.unstubAllGlobals()
})

test('restores the split, preserves edits while collapsed and saves the keyboard layout on unmount', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  const root = createRoot(container)
  localStorage.setItem(props.storageKey, JSON.stringify({ width: 50, collapsed: false }))
  act(() => {
    root.render(createElement(WorkspacePanels, props))
  })
  const handle = container.querySelector('button[role="separator"]')
  const toggle = container.querySelector('button[aria-expanded]')
  const input = container.querySelector('input')
  if (!(toggle instanceof HTMLButtonElement) || !handle || !input) throw new Error('Missing workspace controls')
  expect(handle.getAttribute('aria-valuenow')).toBe('50')
  input.value = 'In progress'
  act(() => {
    handle.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }))
  })
  act(() => {
    toggle.click()
  })
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(handle.hasAttribute('hidden')).toBe(true)
  act(() => {
    toggle.click()
  })
  expect(container.querySelector('input')?.value).toBe('In progress')
  act(() => {
    root.unmount()
  })
  expect(localStorage.getItem(props.storageKey)).toBe(JSON.stringify({ width: 52, collapsed: false }))
})

test.each(['{', '{"width":95,"collapsed":true}', 'x'.repeat(100_000)])('ignores invalid layouts %#', raw => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  const root = createRoot(container)
  localStorage.setItem(props.storageKey, raw)
  act(() => {
    root.render(createElement(WorkspacePanels, props))
  })
  expect(container.querySelector('[role="separator"]')?.getAttribute('aria-valuenow')).toBe('60')
  act(() => {
    root.unmount()
  })
})
