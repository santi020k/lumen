// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Tour, type TourProps, type TourStep } from './components.js'
import { resolveTourStepKeys } from './tour-helpers.js'

const defaultSteps: TourStep[] = [
  { content: 'First step details', target: '#first-target', title: 'Step 1' },
  { content: 'Second step details', target: '#second-target', title: 'Step 2' }
]

let container: HTMLDivElement
let root: Root

const run = async (action: () => void): Promise<void> => {
  await act(async () => {
    action()

    await Promise.resolve()
  })
}

const render = (props: TourProps = {}, includeOpener = true) =>
  run(() => {
    root.render(
      <>
        {includeOpener && (
          <button data-ui-tour-open={`#${props.id ?? 'tour:1'}`} id="opener" type="button">
            Start tour
          </button>
        )}
        <div id="first-target">First</div>
        <div id="second-target">Second</div>
        <Tour id="tour:1" steps={defaultSteps} {...props} />
      </>
    )
  })

const getElement = (selector: string): HTMLElement => {
  const found = container.querySelector(selector)

  if (!(found instanceof HTMLElement)) throw new Error(`Missing element: ${selector}`)

  return found
}

const tourRoot = () => getElement('[data-ui-tour]')
const popover = () => getElement('[data-ui-tour-popover]')
const stepsEls = () => [...container.querySelectorAll<HTMLDivElement>('[data-ui-tour-step]')]

const click = (target: HTMLElement) =>
  run(() => {
    target.click()
  })

beforeEach(() => {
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

  vi.restoreAllMocks()

  vi.unstubAllGlobals()
})

test('sets React ownership and dialog accessibility attributes, and opens from defaultOpen', async () => {
  await render({ defaultOpen: true, label: 'Onboarding tour' }, false)

  expect(tourRoot().dataset.uiOwner).toBe('react')
  expect(tourRoot().dataset.uiBound).toBe('true')
  expect(tourRoot().hidden).toBe(false)
  expect(popover().getAttribute('role')).toBe('dialog')
  expect(popover().getAttribute('aria-modal')).toBe('false')
  expect(popover().getAttribute('aria-label')).toBe('Onboarding tour')
  expect(popover().tabIndex).toBe(-1)

  await click(getElement('[data-ui-tour-close]'))

  expect(tourRoot().hidden).toBe(true)
})

test('opens via [data-ui-tour-open], positions popover, navigates with Back/Next, and restores focus', async () => {
  await render({ prevLabel: 'Back' })

  const firstRect = new DOMRect(44, 0, 100, 120)
  const secondRect = new DOMRect(88, 0, 100, 260)

  vi.spyOn(getElement('#first-target'), 'getBoundingClientRect').mockReturnValue(firstRect)

  vi.spyOn(getElement('#second-target'), 'getBoundingClientRect').mockReturnValue(secondRect)

  const opener = getElement('#opener')

  expect(tourRoot().hidden).toBe(true)
  expect(popover().getAttribute('aria-label')).toBe('Guided tour')

  await run(() => {
    opener.focus()

    opener.click()
  })

  expect(tourRoot().hidden).toBe(false)
  expect(popover().style.top).toBe('128px')
  expect(popover().style.left).toBe('44px')
  expect(document.activeElement).toBe(stepsEls()[0]?.querySelector('[data-ui-tour-close]'))
  expect(stepsEls()[0]?.querySelector('[data-ui-tour-prev]')).toBeNull()

  const nextButton = stepsEls()[0]?.querySelector<HTMLButtonElement>('[data-ui-tour-next]')

  if (!nextButton) throw new Error('Missing Next button')

  await click(nextButton)

  expect(stepsEls()[0]?.hidden).toBe(true)
  expect(stepsEls()[1]?.hidden).toBe(false)
  expect(popover().style.top).toBe('268px')
  expect(popover().style.left).toBe('88px')

  const prevButton = stepsEls()[1]?.querySelector<HTMLButtonElement>('[data-ui-tour-prev]')

  if (!prevButton) throw new Error('Missing Back button')

  expect(document.activeElement).toBe(prevButton)

  await click(prevButton)

  expect(stepsEls()[0]?.hidden).toBe(false)

  await run(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  })

  expect(tourRoot().hidden).toBe(true)
  expect(document.activeElement).toBe(opener)
})

test('clamps step indices, supports controlled open/step, and closes past the last step or backdrop', async () => {
  const onOpenChange = vi.fn()
  const onStepChange = vi.fn()

  await render({ defaultOpen: true, defaultStep: 99, onOpenChange, onStepChange, prevLabel: 'Back' })

  expect(stepsEls()[1]?.hidden).toBe(false)

  await click(getElement('[data-ui-tour-backdrop]'))

  expect(tourRoot().hidden).toBe(true)
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

  await render({ onOpenChange, onStepChange, open: true, prevLabel: 'Back', step: 0 })

  const nextButton = stepsEls()[0]?.querySelector<HTMLButtonElement>('[data-ui-tour-next]')

  if (!nextButton) throw new Error('Missing Next button')

  await click(nextButton)
  expect(onStepChange).toHaveBeenCalledExactlyOnceWith(1)
  expect(stepsEls()[0]?.hidden).toBe(false)

  await render({ onOpenChange, onStepChange, open: true, prevLabel: 'Back', step: 1 })
  await click(getElement('[data-ui-tour-close]'))
  expect(onOpenChange).toHaveBeenLastCalledWith(false)
})

test('tolerates invalid target selectors, falls back focus to popover, and ignores modified Escape', async () => {
  const steps: TourStep[] = [{ content: 'Broken target', target: '[' }]

  await render({ defaultOpen: true, steps })

  expect(popover().getAttribute('aria-label')).toBe('Guided tour')

  const closeBtn = stepsEls()[0]?.querySelector<HTMLButtonElement>('[data-ui-tour-close]')

  if (!closeBtn) throw new Error('Missing close button')

  closeBtn.disabled = true

  await run(() => {
    root.render(<Tour defaultOpen id="tour:fallback" steps={[{ content: 'No buttons', target: '[' }]} />)
  })

  const customStepRoot = getElement('[data-ui-tour]')
  const customClose = customStepRoot.querySelector<HTMLButtonElement>('[data-ui-tour-close]')

  if (customClose) customClose.setAttribute('disabled', '')

  await run(() => {
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        key: 'Escape'
      })
    )
  })

  expect(customStepRoot.hidden).toBe(false)

  const prevented = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

  prevented.preventDefault()

  await run(() => {
    document.dispatchEvent(prevented)
  })

  expect(customStepRoot.hidden).toBe(false)
})

test('falls back focus to popover when active step has no focusable controls and cleans up opener on unmount', async () => {
  // The opener lives outside the React tree so the test can remove it without breaking reconciliation.
  const opener = document.createElement('button')

  opener.dataset.uiTourOpen = '#slotted-tour'
  opener.id = 'slotted-opener'
  opener.type = 'button'
  opener.textContent = 'Open'

  document.body.append(opener)

  await run(() => {
    root.render(<Tour id="slotted-tour" steps={[]} />)
  })

  await run(() => {
    opener.focus()

    opener.click()
  })

  expect(tourRoot().hidden).toBe(false)
  expect(document.activeElement).toBe(popover())

  await run(() => {
    opener.remove()

    document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  })

  expect(tourRoot().hidden).toBe(true)

  await run(() => {
    root.render(
      <button data-ui-tour-open="#slotted-tour" id="stale-opener" type="button">
        Open
      </button>
    )
  })

  await click(getElement('#stale-opener'))

  expect(container.querySelector('[data-ui-tour]')).toBeNull()
})

test('generates unique step keys for repeated targets and identical copy across transitions', async () => {
  const repeatedSteps: TourStep[] = [
    { content: 'Same copy', target: '#first-target', title: 'Repeat' },
    { content: 'Same copy', target: '#first-target', title: 'Repeat' },
    { content: 'Distinct copy', target: '#first-target', title: 'Third' }
  ]

  expect(resolveTourStepKeys(repeatedSteps)).toEqual([
    'step:#first-target\u0000Repeat\u0000Same copy',
    'step:#first-target\u0000Repeat\u0000Same copy#2',
    'step:#first-target\u0000Third\u0000Distinct copy'
  ])

  await render({ defaultOpen: true, prevLabel: 'Back', steps: repeatedSteps })

  const stepNodes = stepsEls()

  expect(stepNodes).toHaveLength(3)
  expect(stepNodes[0]?.hidden).toBe(false)

  await click(getElement('[data-ui-tour-step]:not([hidden]) [data-ui-tour-next]'))
  expect(stepsEls()[1]?.hidden).toBe(false)

  await click(getElement('[data-ui-tour-step]:not([hidden]) [data-ui-tour-next]'))
  expect(stepsEls()[2]?.hidden).toBe(false)

  await click(getElement('[data-ui-tour-step]:not([hidden]) [data-ui-tour-prev]'))
  expect(stepsEls()[1]?.hidden).toBe(false)
})

test('preserves step DOM element identity on prepend/reorder and clamps when shrinking', async () => {
  const stepA: TourStep = { content: 'Alpha copy', target: '#first-target', title: 'Alpha' }
  const stepB: TourStep = { content: 'Beta copy', target: '#second-target', title: 'Beta' }
  const stepC: TourStep = { content: 'Gamma copy', target: '#first-target', title: 'Gamma' }

  await render({ defaultOpen: true, defaultStep: 1, prevLabel: 'Back', steps: [stepA, stepB] })

  const initialA = stepsEls()[0]
  const initialB = stepsEls()[1]

  expect(initialB?.hidden).toBe(false)

  await render({ defaultOpen: true, defaultStep: 1, prevLabel: 'Back', steps: [stepC, stepB, stepA] })

  const reordered = stepsEls()

  expect(reordered[1]).toBe(initialB)
  expect(reordered[2]).toBe(initialA)
  expect(reordered[1]?.hidden).toBe(false)

  const secondNext = reordered[1]?.querySelector<HTMLButtonElement>('[data-ui-tour-next]')

  if (!secondNext) throw new Error('Missing Next button')

  await click(secondNext)
  expect(stepsEls()[2]?.hidden).toBe(false)

  await render({ defaultOpen: true, defaultStep: 1, prevLabel: 'Back', steps: [stepC] })

  const shrunk = stepsEls()

  expect(shrunk).toHaveLength(1)
  expect(shrunk[0]?.hidden).toBe(false)
})

test('uses trimmed step.id to preserve step DOM identity across copy updates', async () => {
  const initialSteps: TourStep[] = [
    { content: 'Original body', id: '  welcome-step  ', target: '#first-target', title: 'Original title' },
    { content: 'Duplicate id body', id: 'welcome-step', target: '#second-target', title: 'Second' }
  ]

  expect(resolveTourStepKeys(initialSteps)).toEqual(['id:welcome-step', 'id:welcome-step#2'])

  await render({ defaultOpen: true, steps: initialSteps })

  const initialNode = stepsEls()[0]

  await render({
    defaultOpen: true,
    steps: [
      { content: 'Updated body', id: 'welcome-step', target: '#first-target', title: 'Updated title' },
      { content: 'Duplicate id body', id: 'welcome-step', target: '#second-target', title: 'Second' }
    ]
  })

  const updatedNode = stepsEls()[0]

  expect(updatedNode).toBe(initialNode)
  expect(updatedNode?.querySelector('.ui-tour__title')?.textContent).toBe('Updated title')
  expect(updatedNode?.querySelector('.ui-tour__content')?.textContent).toBe('Updated body')
})

test('repositions an open step when its target changes without changing the step count', async () => {
  await render()

  vi.spyOn(getElement('#first-target'), 'getBoundingClientRect').mockReturnValue(new DOMRect(44, 0, 100, 120))
  vi.spyOn(getElement('#second-target'), 'getBoundingClientRect').mockReturnValue(new DOMRect(88, 0, 100, 260))

  await render({ open: true, steps: [{ id: 'intro', content: 'Introduction', target: '#first-target' }] })

  expect(popover().style.left).toBe('44px')
  expect(popover().style.top).toBe('128px')

  await render({ open: true, steps: [{ id: 'intro', content: 'Introduction', target: '#second-target' }] })

  expect(popover().style.left).toBe('88px')
  expect(popover().style.top).toBe('268px')
})
