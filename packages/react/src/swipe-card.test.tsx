// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { SwipeCard } from './index.js'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const query = (selector: string): HTMLElement => {
  const element = container.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const pointer = (target: Element, type: string, x: number, time: number): void => {
  const event = new PointerEvent(type, {
    bubbles: true,
    button: 0,
    cancelable: true,
    clientX: x,
    clientY: 0,
    isPrimary: true,
    pointerId: 1
  })

  Object.defineProperty(event, 'timeStamp', { value: time })

  target.dispatchEvent(event)
}

const renderCard = (onSwipe: (direction: 'end' | 'start') => void): void => {
  act(() => {
    root.render(
      <SwipeCard
        endAction={{ announcement: 'Saved for later', label: 'Save', tone: 'success' }}
        label="Article"
        onSwipe={onSwipe}
        startAction={{ label: 'Skip' }}
      >
        <h3>Title</h3>
      </SwipeCard>
    )
  })
}

describe('SwipeCard', () => {
  it('server-renders the shared markup contract with visible buttons and a polite status', () => {
    const html = renderToStaticMarkup(
      <SwipeCard endAction={{ label: 'Save' }} label="Article" startAction={{ label: 'Skip', tone: 'danger' }}>
        Body
      </SwipeCard>
    )

    expect(html).toContain('class="ui-swipe-card"')
    expect(html).toContain('role="group"')
    expect(html).toContain('aria-label="Article"')
    expect(html).toContain('data-ui-swipe-card="true"')
    expect(html).toContain('data-ui-owner="react"')
    expect(html).toContain('data-tone="danger" data-ui-swipe-card-action="start" type="button">Skip</button>')
    expect(html).toContain('data-tone="brand" data-ui-swipe-card-action="end" type="button">Save</button>')
    expect(html).toMatch(/<span aria-hidden="true" class="ui-swipe-card__cue" data-direction="start"/u)
    expect(html).toContain('aria-live="polite"')
    expect(html).toContain('role="status"')
    expect(html).toContain('Swipe the card, press the left or right arrow key, or use the buttons below.')
  })

  it('calls onSwipe once per commit from buttons, keys, and drags', () => {
    const onSwipe = vi.fn<(direction: 'end' | 'start') => void>()

    renderCard(onSwipe)

    const button = query('[data-ui-swipe-card-action="end"]')

    act(() => {
      button.click()
      button.click()
    })

    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe).toHaveBeenCalledWith('end')
    expect(query('[data-slot="swipe-card-status"]').textContent).toBe('Saved for later')
  })

  it('commits from the arrow keys on the focused card', () => {
    const onSwipe = vi.fn<(direction: 'end' | 'start') => void>()

    renderCard(onSwipe)

    const card = query('[data-slot="swipe-card-card"]')

    expect(card.tabIndex).toBe(0)

    act(() => {
      card.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' }))
    })

    expect(onSwipe).toHaveBeenCalledWith('start')
  })

  it('commits a pointer drag past the threshold', () => {
    const onSwipe = vi.fn<(direction: 'end' | 'start') => void>()

    renderCard(onSwipe)

    const card = query('[data-slot="swipe-card-card"]')

    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 200))

    act(() => {
      pointer(card, 'pointerdown', 0, 0)
      pointer(card, 'pointermove', 60, 300)
      pointer(card, 'pointermove', 120, 600)
      pointer(card, 'pointerup', 120, 900)
    })

    expect(onSwipe).toHaveBeenCalledExactlyOnceWith('end')
    expect(query('.ui-swipe-card').dataset.state).toBe('swiped')
  })

  it('uses the latest onSwipe and releases the controller on unmount', () => {
    const first = vi.fn<(direction: 'end' | 'start') => void>()
    const second = vi.fn<(direction: 'end' | 'start') => void>()

    renderCard(first)
    renderCard(second)

    const button = query('[data-ui-swipe-card-action="start"]')

    act(() => {
      button.click()
    })

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith('start')

    const rootElement = query('.ui-swipe-card')

    act(() => {
      root.render(<p>Next</p>)
    })

    expect(rootElement.isConnected).toBe(false)
    expect(rootElement.dataset.enhanced).toBeUndefined()
  })
})
