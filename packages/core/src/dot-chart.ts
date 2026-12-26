import {
  createLumenDotChartModel,
  decodeLumenDotChartData,
  type LumenDotChartGroup,
  type LumenDotChartItem,
  lumenDotChartStyleCount
} from './dot-chart-model.js'
import { createDotLayer, type DotColor, type DotScene, markDots } from './dot-engine.js'
import { clampDot, createDotRandom, followDot } from './dot-model.js'

/** Sunflower spacing: each dot turns by this angle from the one before it. */
const goldenAngle = Math.PI * (3 - Math.sqrt(5))
/** Room under each group for its count and name. */
const labelHeight = 64
const groupGap = 26
const widestGap = 90
const largestDot = 18

interface ChartDot {
  delay: number
  isPending: boolean
  item: LumenDotChartItem
  lift: number
  phase: number
  scale: number
  speedX: number
  speedY: number
  style: number
  targetX: number
  targetY: number
  x: number
  y: number
}

/** Radius of a group in dots. */
const groupReach = (count: number): number => Math.sqrt(count) + 0.9

/** Groups share one row while they fit, then the two largest take a row of their own. */
export const arrangeDotGroups = (groups: readonly LumenDotChartGroup[], width: number): LumenDotChartGroup[][] => {
  const perRow = width >= 640 ? 6 : 3
  const rows: LumenDotChartGroup[][] = []
  let rest = [...groups]

  if (width < 640 && groups.length > 2) {
    rows.push(rest.slice(0, 2))

    rest = rest.slice(2)
  }

  while (rest.length > 0) {
    rows.push(rest.slice(0, perRow))

    rest = rest.slice(perRow)
  }

  return rows
}

/** The largest dot that lets every row fit its width and all rows fit the height. */
export const fitDotGroups = (rows: readonly LumenDotChartGroup[][], width: number, height: number): number => {
  const widths = rows.map(row => {
    const reach = row.reduce((total, group) => total + 2 * groupReach(group.count), 0)

    return (width - groupGap * (row.length - 1)) / Math.max(1, reach)
  })
  const tallest = rows.reduce((total, row) => total + 2 * groupReach(Math.max(0, ...row.map(group => group.count))), 0)

  return clampDot(Math.min(...widths, (height - labelHeight * rows.length) / Math.max(1, tallest)), 1, largestDot)
}

/**
 * Runs a DotChart: one dot for each item, packed into its group. Changing the group sends the same
 * dots to their new places, so a reader can follow who moved where.
 */
export const bindLumenDotChart = (root: HTMLElement): (() => void) => {
  const plot = root.querySelector<HTMLElement>('.ui-dot-chart__plot')
  const list = root.querySelector<HTMLElement>('.ui-dot-chart__groups')
  const tag = root.querySelector<HTMLElement>('.ui-dot-chart__tag')

  if (!plot || !list) return () => undefined

  let source: string | undefined
  let items: LumenDotChartItem[] = []
  let dots: ChartDot[] = []
  let size = 0
  let targetSize = 0
  let grouping = ''
  let hot: ChartDot | undefined

  const readItems = (): void => {
    if (root.dataset.items === source) return

    source = root.dataset.items

    items = decodeLumenDotChartData(source)

    const random = createDotRandom(77)

    dots = items.map((item, index) => {
      const old = dots[index]

      return {
        delay: 0,
        isPending: item.pending === true,
        item,
        lift: 0,
        phase: random() * Math.PI * 2,
        scale: random(),
        speedX: old?.speedX ?? 0,
        speedY: old?.speedY ?? 0,
        style: 0,
        targetX: 0,
        targetY: 0,
        x: old?.x ?? Number.NaN,
        y: old?.y ?? Number.NaN
      }
    })
  }

  /** Writes the group labels only when the page changed the grouping by itself, as in plain HTML. */
  const syncLabels = (groups: readonly LumenDotChartGroup[]): HTMLElement[] => {
    const current = [...list.querySelectorAll<HTMLElement>(':scope > li')]
    const isCurrent =
      current.length === groups.length &&
      groups.every((group, index) => {
        const label = current[index]

        return label?.dataset.group === group.name && label.dataset.count === String(group.count)
      })

    if (isCurrent) return current

    const labels = groups.map(group => {
      const label = root.ownerDocument.createElement('li')
      const count = root.ownerDocument.createElement('strong')
      const name = root.ownerDocument.createElement('span')

      label.dataset.group = group.name

      label.dataset.count = String(group.count)

      count.textContent = String(group.count)

      name.textContent = group.name

      label.append(count, ' ', name)

      return label
    })

    list.replaceChildren(...labels)

    return labels
  }

  const place = (width: number, height: number): void => {
    readItems()

    const { colorBy, groupBy, otherLabel, totalLabel } = root.dataset
    const model = createLumenDotChartModel({ colorBy, data: items, groupBy, otherLabel, totalLabel })
    const labels = syncLabels(model.groups)
    const rows = arrangeDotGroups(model.groups, width)
    const walks = grouping !== '' && grouping !== `${groupBy}:${colorBy}`

    grouping = `${groupBy}:${colorBy}`

    targetSize = fitDotGroups(rows, width, height)

    const tall = rows.reduce(
      (total, row) => total + 2 * groupReach(Math.max(0, ...row.map(group => group.count))) * targetSize + labelHeight,
      0
    )
    let top = (height - tall) / 2
    let position = 0

    for (const row of rows) {
      const tallest = groupReach(Math.max(0, ...row.map(group => group.count))) * targetSize
      const wide = row.reduce((total, group) => total + 2 * groupReach(group.count) * targetSize, 0)
      const gap = Math.min(widestGap, (width - wide) / Math.max(1, row.length))
      let left = (width - wide - gap * (row.length - 1)) / 2

      for (const group of row) {
        const reach = groupReach(group.count) * targetSize
        const centerX = left + reach
        const centerY = top + tallest * 2 - reach
        const index = position
        const members = dots
          .flatMap((dot, item) => (model.memberships[item] === index ? [{ dot, style: model.styles[item] ?? 0 }] : []))
          .sort(
            (first, second) => Number(first.dot.isPending) - Number(second.dot.isPending) || first.style - second.style
          )

        for (const [order, { dot, style }] of members.entries()) {
          const distance = Math.sqrt(order + 0.5) * targetSize

          dot.style = style

          dot.targetX = centerX + Math.cos(order * goldenAngle) * distance

          dot.targetY = centerY + Math.sin(order * goldenAngle) * distance

          // A resize moves dots at once; a new question makes them walk, each with its own start.
          if (!walks || Number.isNaN(dot.x)) {
            dot.x = dot.targetX

            dot.y = dot.targetY
          } else dot.delay = dot.scale * 0.28
        }

        const label = labels[index]

        if (label) label.style.cssText = `left:${centerX}px;top:${top + tallest * 2 + 8}px`

        left += 2 * reach + gap

        position += 1
      }

      top += tallest * 2 + labelHeight
    }

    if (size === 0 || !walks) size = targetSize
  }

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, context, elapsed, still, time } = frame

      if (dots.length === 0) return 'rest'

      markDots(root, 'live')

      size = followDot(size, targetSize, frame, 6)

      const palette = [color('ui-dot-tone'), color(root.dataset.tone === 'accent' ? 'brand' : 'accent')] as const
      const neutral: DotColor[] = ['ink-muted', 'ink-soft']
      let isMoving = size !== targetSize
      let hasPending = false

      context.lineWidth = Math.max(1.6, size * 0.2)

      for (const dot of dots) {
        if (still) {
          dot.x = dot.targetX

          dot.y = dot.targetY

          dot.speedX = 0

          dot.speedY = 0
        } else {
          dot.delay -= elapsed

          if (dot.delay <= 0) {
            dot.speedX += ((dot.targetX - dot.x) * 62 - dot.speedX * 11.5) * elapsed

            dot.speedY += ((dot.targetY - dot.y) * 62 - dot.speedY * 11.5) * elapsed

            dot.x += dot.speedX * elapsed

            dot.y += dot.speedY * elapsed
          } else isMoving = true
        }

        const isAway = Math.abs(dot.targetX - dot.x) + Math.abs(dot.targetY - dot.y) > 0.2

        if (isAway || Math.abs(dot.speedX) + Math.abs(dot.speedY) > 1) isMoving = true

        const liftTarget = dot === hot ? 1 : 0

        dot.lift = followDot(dot.lift, liftTarget, frame, 14)

        if (dot.lift !== liftTarget) isMoving = true
        if (dot.isPending) hasPending = true

        const wander = dot.isPending ? size * 0.4 : 0
        const x = dot.x + Math.cos(time * (1.2 + dot.scale) + dot.phase) * wander
        const y = dot.y + Math.sin(time * (1.4 + dot.scale) + dot.phase) * wander
        const radius = size * (dot.isPending ? 0.42 : 0.82) * (1 + 0.3 * dot.lift)
        const style = dot.style % lumenDotChartStyleCount
        const group = style < 3 ? 0 : 1

        if (style % 3 === 1) {
          context.strokeStyle = palette[group]

          context.beginPath()

          context.arc(x, y, Math.max(0.8, radius - context.lineWidth / 2), 0, Math.PI * 2)

          context.stroke()
        } else batch.add(style % 3 === 0 ? palette[group] : color(neutral[group] ?? 'ink-muted'), 1, x, y, radius)
      }

      if (isMoving) return 'move'

      return hasPending ? 'drift' : 'rest'
    },
    layout: place
  }

  const layer = createDotLayer(plot, scene)

  if (!layer) return () => undefined

  const abort = new AbortController()
  const { signal } = abort

  const point = (dot: ChartDot | undefined): void => {
    if (dot === hot) return

    hot = dot

    if (tag) {
      const label = dot?.item.label ?? ''

      tag.hidden = label === ''

      tag.textContent = label

      if (dot && label) {
        const half = tag.offsetWidth / 2
        const x = clampDot(dot.targetX, half, Math.max(half, plot.clientWidth - half))

        tag.style.transform = `translate(${x}px, ${dot.targetY - size - 8}px) translate(-50%, -100%)`
      }
    }

    layer.wake()
  }

  plot.addEventListener(
    'pointermove',
    event => {
      const bounds = plot.getBoundingClientRect()
      const x = event.clientX - bounds.left
      const y = event.clientY - bounds.top
      let nearest: ChartDot | undefined
      let distance = size * 1.4

      for (const dot of dots) {
        const away = Math.hypot(dot.x - x, dot.y - y)

        if (away < distance) {
          distance = away

          nearest = dot
        }
      }

      point(nearest?.item.label ? nearest : undefined)
    },
    { passive: true, signal }
  )

  plot.addEventListener(
    'pointerleave',
    () => {
      point(undefined)
    },
    { signal }
  )

  const observer = new MutationObserver(records => {
    const isChange = records.some(record => record.target === root || record.target === list)

    if (isChange) layer.refresh()
  })

  observer.observe(root, {
    attributeFilter: ['data-color-by', 'data-group-by', 'data-items', 'data-tone'],
    attributes: true
  })

  observer.observe(list, { childList: true })

  return () => {
    abort.abort()

    observer.disconnect()

    layer.destroy()

    for (const label of list.querySelectorAll<HTMLElement>(':scope > li')) label.removeAttribute('style')

    if (tag) tag.hidden = true

    delete root.dataset.dots
  }
}
