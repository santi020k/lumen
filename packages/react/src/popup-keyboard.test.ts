// @vitest-environment jsdom

import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'

import { expect, test, vi } from 'vitest'

import { Tooltip, TooltipContent } from './components.js'
import { useDropdownMenu, useTooltip } from './index.js'

interface PopupProps {
  changes: boolean[]
  kind: 'dropdown' | 'tooltip'
}

const Popup = ({ changes, kind }: PopupProps) => {
  const options = { defaultOpen: true, onOpenChange: (open: boolean) => changes.push(open) }
  const dropdown = useDropdownMenu(options)
  const tooltip = useTooltip(options)

  return kind === 'dropdown'
    ? createElement('div', dropdown.panelProps, 'Panel')
    : createElement('div', tooltip.rootProps, 'Tooltip owner')
}

for (const kind of ['dropdown', 'tooltip'] as const) {
  test(`${kind} handles only unclaimed, non-composing Escape events`, () => {
    const changes: boolean[] = []
    const container = document.createElement('div')
    const root = createRoot(container)

    document.body.append(container)
    try {
      act(() => {
        root.render(createElement(Popup, { changes, kind }))
      })
      const target = container.firstElementChild

      if (!target) throw new Error('Expected popup owner')
      for (const state of ['canceled', 'composing', 'ordinary'] as const) {
        const event = new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: 'Escape',
          isComposing: state === 'composing'
        })

        if (state === 'canceled') event.preventDefault()
        act(() => {
          target.dispatchEvent(event)
        })
        expect(changes).toEqual(state === 'ordinary' ? [false] : [])
      }
    } finally {
      act(() => {
        root.unmount()
      })
      container.remove()
    }
  })
}

test('Tooltip composes consumer onFocus and onBlur handlers while keeping focus open/close behavior', () => {
  vi.useFakeTimers()
  const onFocus = vi.fn()
  const onBlur = vi.fn()
  const container = document.createElement('div')
  const outside = document.createElement('button')
  const root = createRoot(container)

  document.body.append(container, outside)
  try {
    act(() => {
      root.render(
        createElement(
          Tooltip,
          { onBlur, onFocus },
          createElement('button', { id: 'help-trigger', type: 'button' }, 'Help'),
          createElement(TooltipContent, {}, 'Helpful tip')
        )
      )
    })

    const trigger = container.querySelector<HTMLButtonElement>('#help-trigger')
    const tooltip = container.querySelector<HTMLElement>('[role="tooltip"]')

    if (!trigger || !tooltip) throw new Error('Expected tooltip elements')

    expect(tooltip.hidden).toBe(true)

    act(() => {
      trigger.focus()
      vi.advanceTimersByTime(0)
    })

    expect(onFocus).toHaveBeenCalledOnce()
    expect(tooltip.hidden).toBe(false)

    act(() => {
      outside.focus()
    })

    expect(onBlur).toHaveBeenCalledOnce()
    expect(tooltip.hidden).toBe(true)
  } finally {
    act(() => {
      root.unmount()
    })
    container.remove()
    outside.remove()
    vi.useRealTimers()
  }
})
