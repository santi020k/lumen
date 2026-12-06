// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { initProgress, readProgressChangeDetail } from './runtime/controllers/progress.js'

const renderProgress = (max = '100', value = '40'): { indicator: HTMLElement; root: HTMLElement } => {
  document.body.innerHTML = `
    <div data-ui-progress role="progressbar" aria-label="Upload" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}">
      <span data-slot="progress-indicator"></span>
    </div>
  `

  const root = document.querySelector<HTMLElement>('[data-ui-progress]')
  const indicator = document.querySelector<HTMLElement>('[data-slot="progress-indicator"]')

  if (!root || !indicator) throw new Error('Expected progress fixture')

  initProgress(document)

  return { indicator, root }
}

const dispatch = (root: HTMLElement, detail: unknown): void => {
  root.dispatchEvent(new CustomEvent('ui:progress-change', { detail }))
}

const state = (root: HTMLElement, indicator: HTMLElement) => ({
  max: root.getAttribute('aria-valuemax'),
  value: root.getAttribute('aria-valuenow'),
  width: indicator.style.width
})

afterEach(() => {
  document.body.replaceChildren()
})

test('reads only numeric progress fields from unknown event detail', () => {
  expect(readProgressChangeDetail(null)).toEqual({})
  expect(readProgressChangeDetail('50')).toEqual({})
  expect(readProgressChangeDetail({ max: '200', value: 20 })).toEqual({ max: undefined, value: 20 })
  expect(readProgressChangeDetail({ value: 20, valueLabel: '1 of 5' })).toEqual({ value: 20, valueLabel: '1 of 5' })
  expect(readProgressChangeDetail({ valueLabel: 3 })).toEqual({ valueLabel: undefined })
  // An empty label falls back to the percentage.
  expect(readProgressChangeDetail({ value: 20, valueLabel: '' })).toEqual({ value: 20, valueLabel: undefined })
})

test('ignores null and malformed detail without throwing or changing values', () => {
  const { indicator, root } = renderProgress()

  for (const detail of [null, undefined, 'bad', 7, { value: '60' }]) {
    expect(() => {
      dispatch(root, detail)
    }).not.toThrow()
    expect(state(root, indicator)).toEqual({ max: '100', value: '40', width: '40%' })
  }

  root.dispatchEvent(new Event('ui:progress-change'))
  expect(state(root, indicator)).toEqual({ max: '100', value: '40', width: '40%' })
})

test('rejects non-finite max and value updates while keeping finite ARIA values', () => {
  const { indicator, root } = renderProgress()

  dispatch(root, { max: Number.POSITIVE_INFINITY, value: 50 })
  expect(state(root, indicator)).toEqual({ max: '100', value: '50', width: '50%' })

  dispatch(root, { max: Number.NaN, value: Number.NaN })
  expect(state(root, indicator)).toEqual({ max: '100', value: '50', width: '50%' })

  dispatch(root, { value: Number.POSITIVE_INFINITY })
  expect(state(root, indicator)).toEqual({ max: '100', value: '50', width: '50%' })

  dispatch(root, { max: 200, value: 300 })
  expect(state(root, indicator)).toEqual({ max: '200', value: '200', width: '100%' })

  dispatch(root, { max: 50 })
  expect(state(root, indicator)).toEqual({ max: '50', value: '50', width: '100%' })
})

test('recovers finite state from invalid server-rendered attributes', () => {
  const { indicator, root } = renderProgress('Infinity', 'NaN')

  dispatch(root, {})
  expect(state(root, indicator)).toEqual({ max: '100', value: '0', width: '0%' })
})

const renderValueProgress = (valueText = '40%', valueLabel?: string) => {
  document.body.innerHTML = `
    <div data-ui-progress role="progressbar" class="ui-progress ui-progress--with-value" aria-label="Upload"
      aria-valuemin="0" aria-valuemax="100" aria-valuenow="40"${valueLabel === undefined ? '' : ` aria-valuetext="${valueLabel}"`}>
      <span class="ui-progress__track"><span class="ui-progress__bar" data-slot="progress-indicator" style="width: 40%"></span></span>
      <span class="ui-progress__value" aria-hidden="true">${valueText}</span>
    </div>
  `

  const root = document.querySelector<HTMLElement>('[data-ui-progress]')
  const indicator = document.querySelector<HTMLElement>('.ui-progress__track > [data-slot="progress-indicator"]')
  const value = document.querySelector<HTMLElement>('.ui-progress__value')

  if (!root || !indicator || !value) throw new Error('Expected progress fixture with a visible value')

  initProgress(document)

  return { indicator, root, value }
}

test('updates the tracked bar and the visible rounded percentage', () => {
  const { indicator, root, value } = renderValueProgress()

  dispatch(root, { max: 3, value: 2 })
  expect(root.getAttribute('aria-valuemax')).toBe('3')
  expect(root.getAttribute('aria-valuenow')).toBe('2')
  expect(Number.parseFloat(indicator.style.width)).toBeCloseTo(66.667, 2)
  expect(value.textContent).toBe('67%')
  expect(root.hasAttribute('aria-valuetext')).toBe(false)
})

test('shows and announces a label sent with the update', () => {
  const { root, value } = renderValueProgress()

  dispatch(root, { value: 60, valueLabel: '3 of 5 files' })
  expect(value.textContent).toBe('3 of 5 files')
  expect(root.getAttribute('aria-valuetext')).toBe('3 of 5 files')
})

test('replaces a stale custom label with the percentage when only the value changes', () => {
  const { root, value } = renderValueProgress('2 of 5 files', '2 of 5 files')

  dispatch(root, { value: 80 })
  expect(value.textContent).toBe('80%')
  expect(root.hasAttribute('aria-valuetext')).toBe(false)
})

test('keeps a custom label when an update changes nothing', () => {
  const { root, value } = renderValueProgress('2 of 5 files', '2 of 5 files')

  for (const detail of [null, {}, { value: 40 }, { valueLabel: 7 }]) dispatch(root, detail)
  expect(value.textContent).toBe('2 of 5 files')
  expect(root.getAttribute('aria-valuetext')).toBe('2 of 5 files')
})

test('leaves aria-valuetext alone on a progress bar without a visible value', () => {
  const { root } = renderProgress()

  root.setAttribute('aria-valuetext', 'Authored')
  dispatch(root, { value: 70, valueLabel: 'Ignored' })
  expect(root.getAttribute('aria-valuetext')).toBe('Authored')
})
