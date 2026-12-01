// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { HoverCard, type HoverCardProps, PopoverPanel, PopoverTrigger } from './components.js'

let container: HTMLDivElement
let root: Root

const element = (selector: string): HTMLElement => {
  const found = container.querySelector(selector)

  if (!(found instanceof HTMLElement)) throw new Error(`Missing fixture element: ${selector}`)

  return found
}
const run = async (action: () => void): Promise<void> => {
  await act(async () => {
    action()
    await Promise.resolve()
  })
}
const render = (props: HoverCardProps = {}, disabled = false) =>
  run(() => {
    root.render(
      <>
        <HoverCard {...props}>
          <PopoverTrigger disabled={disabled}>Preview</PopoverTrigger>
          <PopoverPanel>
            <a href="#profile">Profile</a>
          </PopoverPanel>
        </HoverCard>
        <button id="outside" type="button">
          Outside
        </button>
      </>
    )
  })
const enter = () =>
  run(() => {
    element('[data-ui-trigger]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
  })
const leave = () =>
  run(() => {
    element('[data-ui-trigger]').dispatchEvent(
      new MouseEvent('mouseout', {
        bubbles: true,
        relatedTarget: element('#outside')
      })
    )
  })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('opens on hover and closes on pointer departure without focused descendants', async () => {
  await render()
  await enter()
  expect(element('[data-ui-trigger]').getAttribute('aria-expanded')).toBe('true')
  expect(element('.ui-popover__panel').hidden).toBe(false)

  await leave()
  await run(() => vi.advanceTimersByTime(150))
  expect(element('.ui-popover__panel').hidden).toBe(true)
})

test('opens on focus, retains focus navigation, and Escape does not reopen on focus restoration', async () => {
  await render()
  await run(() => {
    element('[data-ui-trigger]').focus()
  })
  expect(element('.ui-popover__panel').hidden).toBe(false)
  await run(() => {
    element('a').focus()
  })
  await leave()
  expect(element('.ui-popover__panel').hidden).toBe(false)

  await run(() =>
    element('a').dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key: 'Escape'
      })
    )
  )
  expect(element('.ui-popover__panel').hidden).toBe(true)
  expect(document.activeElement).toBe(element('[data-ui-trigger]'))

  await run(() => {
    element('#outside').focus()
  })
  await run(() => {
    element('[data-ui-trigger]').focus()
  })
  expect(element('.ui-popover__panel').hidden).toBe(false)
  await run(() => {
    element('#outside').focus()
  })
  expect(element('.ui-popover__panel').hidden).toBe(true)
})

test('respects disabled triggers and composed consumer event cancellation', async () => {
  await render({}, true)
  await enter()
  expect(element('.ui-popover__panel').hidden).toBe(true)

  const onMouseEnter = vi.fn<NonNullable<HoverCardProps['onMouseEnter']>>(event => {
    event.preventDefault()
  })

  await render({ onMouseEnter })
  await enter()
  expect(onMouseEnter).toHaveBeenCalledTimes(1)
  expect(element('.ui-popover__panel').hidden).toBe(true)

  await render({
    onFocus: event => {
      event.preventDefault()
    }
  })
  await run(() => {
    element('[data-ui-trigger]').focus()
  })
  expect(element('.ui-popover__panel').hidden).toBe(true)
})

test('controlled state requests changes without overriding the owner', async () => {
  const onOpenChange = vi.fn()

  await render({ onOpenChange, open: false })
  await enter()
  expect(onOpenChange).toHaveBeenCalledWith(true)
  expect(element('.ui-popover__panel').hidden).toBe(true)

  await render({ onOpenChange, open: true })
  await run(() => element('#outside').dispatchEvent(new Event('pointerdown', { bubbles: true })))
  expect(onOpenChange).toHaveBeenLastCalledWith(false)
  expect(element('.ui-popover__panel').hidden).toBe(false)
})

test('defaultOpen initializes local state and raw children retain static content', async () => {
  await render({ defaultOpen: true })
  expect(element('.ui-popover__panel').hidden).toBe(false)

  await run(() => {
    root.render(
      <HoverCard className="custom" glass>
        <a href="#profile">Static preview</a>
      </HoverCard>
    )
  })
  expect(element('aside').classList.contains('custom')).toBe(true)
  expect(element('aside').getAttribute('data-surface')).toBe('glass')
  expect(element('a').textContent).toBe('Static preview')
  expect(container.querySelector('[data-ui-trigger]')).toBeNull()
})

test('pending pointer departure uses the latest callback after a parent rerender', async () => {
  const originalChange = vi.fn()
  const latestChange = vi.fn()

  await render({ onOpenChange: originalChange })
  await enter()
  await leave()
  await run(() => vi.advanceTimersByTime(100))
  await render({ onOpenChange: latestChange })
  await run(() => vi.advanceTimersByTime(50))

  expect(element('.ui-popover__panel').hidden).toBe(true)
  expect(originalChange).toHaveBeenCalledTimes(1)
  expect(latestChange).toHaveBeenCalledWith(false)
})

test('pointer transit across the panel gap cancels delayed closing and unmount clears timers', async () => {
  await render()
  await enter()
  await leave()
  await run(() => vi.advanceTimersByTime(100))
  expect(element('.ui-popover__panel').hidden).toBe(false)

  await run(() => element('a').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })))
  await run(() => vi.advanceTimersByTime(100))
  expect(element('.ui-popover__panel').hidden).toBe(false)

  await leave()
  await run(() => {
    root.render(null)
  })
  expect(vi.getTimerCount()).toBe(0)
})
