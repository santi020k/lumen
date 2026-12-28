/**
 * Dashboard filters. The period select shows one results panel and the status select filters the
 * orders table. Without script, the default period and every order stay visible.
 */
import { getLumenWorkflowTiming } from '@santi020k/lumen-core'

import { isStarterMotionOff } from './shared-motion'

// Each period keeps its own chart so the native select and the enhanced picker stay in sync.
for (const picker of document.querySelectorAll<HTMLSelectElement>('[data-chart-metric]')) {
  const panel = picker.closest<HTMLElement>('[data-period-panel]')
  const field = picker.closest<HTMLElement>('.starter-chart-picker')
  if (!panel || !field) continue

  const update = () => {
    for (const plot of panel.querySelectorAll<HTMLElement>('[data-chart-panel]')) {
      plot.hidden = plot.dataset.chartPanel !== picker.value
    }
    for (const row of panel.querySelectorAll<HTMLElement>('[data-summary]')) {
      row.toggleAttribute('data-featured', row.dataset.summary === picker.value)
    }
  }
  field.hidden = false
  picker.addEventListener('change', update)
  update()
}

const periodSelect = document.querySelector<HTMLSelectElement>('#starter-period')

/*
 * Period motion. The new panel's numbers and charts are already final in the markup; these animations
 * only decorate the change. Bars and same-shaped lines tween from the previous period's geometry, a
 * reshaped line draws in, other marks fade in, and odometers roll again. Reduced motion skips them all.
 */
const geometryProperties = ['cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'd'] as const
const markSelector = '.ui-line-chart [data-ui-chart-motion-key], .ui-bar-chart [data-ui-chart-motion-key]'
let periodAnimations: Animation[] = []

const frameOf = (element: SVGElement): Keyframe => {
  const frame: Keyframe = {}

  for (const property of geometryProperties) {
    const value = element.getAttribute(property)

    if (value === null) continue

    if (property === 'd') {
      if (CSS.supports('d', `path("${value}")`)) frame.d = `path("${value}")`
    } else if (Number.isFinite(Number(value))) {
      frame[property] = `${value}px`
    }
  }

  return frame
}

/** Path commands, so only paths with the same structure interpolate instead of jumping halfway. */
const pathShape = (element: SVGElement): string => (element.getAttribute('d') ?? '').replaceAll(/[^A-Za-z]/gu, '')

/** Marks keyed by chart kind and Lumen's motion key, so a bar never morphs into a line point. */
const readMarks = (panel: Element): Map<string, SVGElement> => {
  const marks = new Map<string, SVGElement>()

  for (const element of panel.querySelectorAll<SVGElement>(markSelector)) {
    const chart = element.closest('.ui-line-chart') ? 'line' : 'bar'
    const key = `${chart}:${element.getAttribute('data-ui-chart-motion-key') ?? ''}`

    if (!marks.has(key)) marks.set(key, element)
  }

  return marks
}

const animate = (element: Element, frames: Keyframe[], options: KeyframeAnimationOptions): void => {
  try {
    periodAnimations.push(element.animate(frames, options))
  } catch {
    /* A browser that can't animate a property shows the final state. */
  }
}

const animatePeriodChange = (previous: HTMLElement | undefined, next: HTMLElement): void => {
  for (const animation of periodAnimations) animation.cancel()

  periodAnimations = []

  if (isStarterMotionOff() || typeof next.animate !== 'function') return

  const { duration, easing } = getLumenWorkflowTiming(next, 'slow')

  if (duration === 0) return

  // Cards and metrics settle in sequence.
  const parts = next.querySelectorAll(':scope > .starter-metrics > *, :scope > .starter-dashboard-row > *')

  for (const [index, part] of [...parts].entries()) {
    animate(
      part,
      [
        { opacity: 0, transform: 'translateY(0.5rem)' },
        { opacity: 1, transform: 'none' }
      ],
      {
        delay: Math.min(index * 45, 270),
        duration,
        easing,
        fill: 'backwards'
      }
    )
  }

  // Odometers already revealed roll again; ones not yet seen roll when Lumen reveals them.
  for (const reel of next.querySelectorAll('.ui-animated-number__reel')) {
    for (const animation of reel.getAnimations()) {
      animation.cancel()
      animation.play()
    }
  }

  const before = previous ? readMarks(previous) : new Map<string, SVGElement>()

  for (const [index, [key, element]] of [...readMarks(next)].entries()) {
    const old = before.get(key)
    const isPath = element.hasAttribute('d')

    if (old && (!isPath || pathShape(old) === pathShape(element))) {
      animate(element, [frameOf(old), frameOf(element)], { duration, easing })
    } else if (element.classList.contains('ui-line-chart__line') && element instanceof SVGGeometryElement) {
      const length = element.getTotalLength()

      animate(
        element,
        [
          { strokeDasharray: `${length}`, strokeDashoffset: `${length}` },
          { strokeDasharray: `${length}`, strokeDashoffset: '0' }
        ],
        { duration: duration * 1.4, easing }
      )
    } else {
      animate(element, [{ opacity: 0 }, { opacity: 1 }], {
        delay: Math.min(index * 12, 240),
        duration,
        easing,
        fill: 'backwards'
      })
    }
  }
}

periodSelect?.addEventListener('change', () => {
  const panels = [...document.querySelectorAll<HTMLElement>('[data-period-panel]')]
  const selected = panels.find(panel => panel.dataset.periodPanel === periodSelect.value)
  const previous = panels.find(panel => !panel.hidden)

  if (!selected) return

  for (const panel of panels) {
    const isSelected = panel === selected

    panel.hidden = !isSelected

    // Sidebar links always reach the sections of the visible panel.
    for (const anchor of panel.querySelectorAll<HTMLElement>('[data-period-anchor]')) {
      if (isSelected) anchor.id = anchor.dataset.periodAnchor ?? ''
      else anchor.removeAttribute('id')
    }
  }

  const label = selected.dataset.periodLabel?.toLowerCase() ?? `last ${periodSelect.value} days`

  document
    .querySelector('[data-period-status]')
    ?.replaceChildren(`Illustrative results for the ${label}, compared with the period before.`)

  if (previous !== selected) animatePeriodChange(previous, selected)
})

const orderStatus = document.querySelector<HTMLSelectElement>('#starter-order-status')

orderStatus?.addEventListener('change', () => {
  const status = orderStatus.value
  let count = 0

  for (const row of document.querySelectorAll<HTMLTableRowElement>('tr[data-order-status]')) {
    row.hidden = status !== 'all' && row.dataset.orderStatus !== status

    if (!row.hidden) count += 1
  }

  const noun = count === 1 ? 'order' : 'orders'
  const filter = status === 'all' ? 'sample' : status.toLowerCase()

  document.querySelector('[data-order-status-message]')?.replaceChildren(`Showing ${count} ${filter} ${noun}.`)
})
