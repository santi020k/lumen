// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Resizable } from './components.js'
import { useResizable } from './hooks.js'

let container: HTMLDivElement
let root: Root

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
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const getResizableParts = () => {
  const resizable = container.querySelector<HTMLElement>('[data-ui-resizable]')
  const handle = container.querySelector<HTMLButtonElement>('[data-ui-resizable-handle]')
  const panels = [...container.querySelectorAll<HTMLElement>('[data-ui-resizable-panel]')]

  if (!resizable || !handle || panels.length < 2) {
    throw new Error('Expected rendered resizable panels and handle')
  }

  return { handle, panels, resizable }
}

test('preserves dragged sizes across parent re-renders with inline defaultSizes', async () => {
  const renderResizable = async (label: string) => {
    await act(async () => {
      await Promise.resolve()
      root.render(
        createElement(
          Resizable,
          { 'aria-label': label, defaultSizes: [30, 70] },
          createElement('div', {}, 'First'),
          createElement('div', {}, 'Second')
        )
      )
    })
  }

  await renderResizable('First render')

  const { handle, panels, resizable } = getResizableParts()

  vi.spyOn(resizable, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100))
  Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() })
  Object.defineProperty(handle, 'hasPointerCapture', { configurable: true, value: () => true })
  Object.defineProperty(handle, 'releasePointerCapture', { configurable: true, value: vi.fn() })

  await act(async () => {
    await Promise.resolve()
    handle.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 60 }))
    handle.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 100 }))
    handle.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }))
  })

  expect(panels[0]?.style.getPropertyValue('--ui-resizable-size')).toBe('50%')
  expect(panels[1]?.style.getPropertyValue('--ui-resizable-size')).toBe('50%')

  await renderResizable('Second render')

  expect(panels[0]?.style.getPropertyValue('--ui-resizable-size')).toBe('50%')
  expect(panels[1]?.style.getPropertyValue('--ui-resizable-size')).toBe('50%')
})

const Harness = ({ onSizesChange }: { onSizesChange: (sizes: number[]) => void }) => {
  const resizable = useResizable({ defaultSizes: [30, 70], onSizesChange, panelCount: 2 })

  return createElement(
    'div',
    resizable.rootProps,
    createElement('div', resizable.getPanelProps(0), 'First'),
    createElement('button', { ...resizable.getHandleProps(0), type: 'button' }),
    createElement('div', resizable.getPanelProps(1), 'Second')
  )
}

test('invokes onSizesChange once per update outside state updaters and clears drag state on cancel and lost capture', async () => {
  const onSizesChange = vi.fn()

  await act(async () => {
    await Promise.resolve()
    root.render(createElement(StrictMode, {}, createElement(Harness, { onSizesChange })))
  })

  const { handle, resizable } = getResizableParts()

  vi.spyOn(resizable, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100))
  Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() })
  Object.defineProperty(handle, 'hasPointerCapture', { configurable: true, value: () => false })

  await act(async () => {
    await Promise.resolve()
    handle.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' }))
  })

  expect(onSizesChange).toHaveBeenCalledTimes(1)
  expect(onSizesChange).toHaveBeenCalledWith([32, 68])

  for (const eventName of ['pointercancel', 'lostpointercapture'] as const) {
    await act(async () => {
      await Promise.resolve()
      handle.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 64 }))
    })

    expect(handle.dataset.active).toBe('true')
    expect(resizable.dataset.resizing).toBe('true')

    await act(async () => {
      await Promise.resolve()
      handle.dispatchEvent(new MouseEvent(eventName, { bubbles: true }))
    })

    expect(handle.dataset.active).toBeUndefined()
    expect(resizable.dataset.resizing).toBeUndefined()
  }
})
