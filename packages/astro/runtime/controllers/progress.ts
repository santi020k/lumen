import { normalizeLumenProgress } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

interface ProgressChangeDetail {
  max?: number | undefined
  value?: number | undefined
  /** Replaces the visible value and `aria-valuetext` of a Progress rendered with `showValue`. */
  valueLabel?: string | undefined
}

export const readProgressChangeDetail = (detail: unknown): ProgressChangeDetail => {
  if (typeof detail !== 'object' || detail === null) return {}

  const max = 'max' in detail && typeof detail.max === 'number' ? detail.max : undefined
  const value = 'value' in detail && typeof detail.value === 'number' ? detail.value : undefined
  // An empty label falls back to the percentage, like the components' `valueLabel`.
  const valueLabel =
    'valueLabel' in detail && typeof detail.valueLabel === 'string' && detail.valueLabel !== ''
      ? detail.valueLabel
      : undefined

  return { max, value, valueLabel }
}

/** Keeps the visible value of `showValue` in step; plain progress bars have no value element. */
const updateValueText = (
  root: HTMLElement,
  percentage: number,
  changed: boolean,
  valueLabel: string | undefined
): void => {
  const valueText = root.querySelector<HTMLElement>('.ui-progress__value')

  if (!valueText) return

  if (valueLabel !== undefined) {
    valueText.textContent = valueLabel

    root.setAttribute('aria-valuetext', valueLabel)

    return
  }

  // A custom label described the previous value; a new value without one falls back to the percentage.
  if (!changed) return

  valueText.textContent = `${String(Math.round(percentage))}%`

  root.removeAttribute('aria-valuetext')
}

const updateProgress = (root: HTMLElement, { max, value, valueLabel }: ProgressChangeDetail): void => {
  const current = normalizeLumenProgress(root.getAttribute('aria-valuemax'), root.getAttribute('aria-valuenow'))

  // Omitted or invalid fields keep the current state instead of resetting it.
  const next = normalizeLumenProgress(
    max !== undefined && Number.isFinite(max) && max > 0 ? max : current.max,
    value !== undefined && Number.isFinite(value) ? value : current.value
  )

  const indicator = root.querySelector<HTMLElement>('[data-slot="progress-indicator"]')

  root.setAttribute('aria-valuemax', String(next.max))

  root.setAttribute('aria-valuenow', String(next.value))

  if (indicator) indicator.style.width = `${next.percentage}%`

  updateValueText(root, next.percentage, next.max !== current.max || next.value !== current.value, valueLabel)
}

export const initProgress = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-progress]')) {
    if (root.dataset.uiProgressBound === 'true') continue

    root.dataset.uiProgressBound = 'true'

    root.addEventListener('ui:progress-change', event => {
      updateProgress(root, readProgressChangeDetail(event instanceof CustomEvent ? event.detail : undefined))
    })
  }
}
