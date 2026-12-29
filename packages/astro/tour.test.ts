// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { cleanupTours, initTours } from './runtime/features/tour.js'

const getLumenTours = (): Record<string, () => void> | undefined =>
  (window as Window & { LumenTours?: Record<string, () => void> }).LumenTours

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
})

afterEach(() => {
  cleanupTours()
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const tourFixture = (id = 'tour:1') => {
  document.body.innerHTML = `
    <button id="opener" data-ui-tour-open="#${id}" type="button">Start tour</button>
    <div id="step-target">Target</div>
    <div data-ui-tour hidden id="${id}">
      <div aria-hidden="true" data-ui-tour-backdrop></div>
      <div aria-label="Guided tour" aria-modal="false" data-ui-tour-popover role="dialog" tabindex="-1">
        <div data-target="#step-target" data-ui-tour-step>
          <p>Step 1</p>
          <button data-ui-tour-close type="button">Close</button>
          <button data-ui-tour-next type="button">Next</button>
        </div>
        <div data-target="#step-target" data-ui-tour-step hidden>
          <p>Step 2</p>
          <button data-ui-tour-prev type="button">Back</button>
          <button data-ui-tour-close type="button">Done</button>
        </div>
      </div>
    </div>
  `

  initTours(document)

  const root = document.getElementById(id)
  const opener = document.querySelector<HTMLButtonElement>('#opener')
  const popover = root?.querySelector<HTMLElement>('[data-ui-tour-popover]')
  const steps = root ? [...root.querySelectorAll<HTMLElement>('[data-ui-tour-step]')] : []

  if (!root || !opener || !popover || steps.length < 2) {
    throw new Error('Expected Tour fixture')
  }

  return { opener, popover, root, steps }
}

test('Tour.astro marks the dialog popover with an accessible label and tabindex="-1"', async () => {
  const source = await readFile(join(dirname(fileURLToPath(import.meta.url)), 'components', 'Tour.astro'), 'utf8')

  expect(source).toContain('aria-label="Guided tour"')
  expect(source).toContain('tabindex="-1"')
  expect(source).toContain('role="dialog"')
})

test('positions the tour above a target near the bottom right corner', () => {
  const { opener, popover } = tourFixture()
  const target = document.getElementById('step-target')
  if (!target) throw new Error('Missing step target')
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(window.innerWidth - 30, window.innerHeight - 40, 20, 30)
  )
  vi.spyOn(popover, 'offsetWidth', 'get').mockReturnValue(260)
  vi.spyOn(popover, 'offsetHeight', 'get').mockReturnValue(120)
  opener.click()
  expect(popover.style.top).toBe(`${window.innerHeight - 168}px`)
  expect(popover.style.left).toBe(`${window.innerWidth - 268}px`)
})

test('opens via opener with colon ID, moves focus across steps, and restores focus on Escape', () => {
  const { opener, root, steps } = tourFixture('tour:1')
  const firstStepClose = steps[0]?.querySelector<HTMLButtonElement>('[data-ui-tour-close]')
  const firstStepNext = steps[0]?.querySelector<HTMLButtonElement>('[data-ui-tour-next]')
  const secondStepPrev = steps[1]?.querySelector<HTMLButtonElement>('[data-ui-tour-prev]')

  if (!firstStepClose || !firstStepNext || !secondStepPrev) throw new Error('Expected step buttons')

  opener.focus()
  opener.click()

  expect(root.hidden).toBe(false)
  expect(document.activeElement).toBe(firstStepClose)

  firstStepNext.click()

  expect(steps[0]?.hidden).toBe(true)
  expect(steps[1]?.hidden).toBe(false)
  expect(document.activeElement).toBe(secondStepPrev)

  secondStepPrev.click()

  expect(steps[0]?.hidden).toBe(false)
  expect(document.activeElement).toBe(firstStepClose)

  document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))

  expect(root.hidden).toBe(true)
  expect(document.activeElement).toBe(opener)
})

test('cleanupTours removes opener and Escape listeners and deletes owned window.LumenTours entry', () => {
  const { opener, root } = tourFixture('tour:cleanup')

  expect(typeof getLumenTours()?.['tour:cleanup']).toBe('function')

  cleanupTours()

  expect(getLumenTours()?.['tour:cleanup']).toBeUndefined()
  expect(root.dataset.uiBound).toBeUndefined()

  opener.click()
  expect(root.hidden).toBe(true)

  initTours(document)

  expect(typeof getLumenTours()?.['tour:cleanup']).toBe('function')

  opener.focus()
  opener.click()
  expect(root.hidden).toBe(false)

  cleanupTours()

  // Escape does nothing after cleanup.
  document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  expect(root.hidden).toBe(false)
})
