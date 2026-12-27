import { createDotLayer, markDots, watchDotFonts } from './dot-engine.js'
import {
  createDotRandom,
  type DotShapeDot,
  gatherDotShape,
  layoutDotShape,
  moveDotShapeDot,
  pushDotShape
} from './dot-model.js'
import { maskFrom } from './dot-shape.js'

const empty = () => undefined

/** Read the browser's actual line breaks, including explicit newlines and wrapping inside a word. */
const textRows = (label: HTMLElement, word: string, origin: DOMRect) => {
  const text = label.firstChild
  const rows: { text: string; x: number; y: number }[] = []

  if (!(text instanceof Text) || text.data !== word || label.getClientRects().length < 2) return rows
  const range = label.ownerDocument.createRange()
  let index = 0
  let top = Number.NaN

  for (const char of word) {
    range.setStart(text, index)
    index += char.length
    range.setEnd(text, index)
    const rect = range.getBoundingClientRect()

    if (!rect.width || char === '\n') continue
    const previous = rows.at(-1)

    if (!previous || Math.abs(rect.top - top) > 2) {
      top = rect.top
      rows.push({ text: char, x: rect.left - origin.left, y: rect.top + rect.height / 2 - origin.top })
    } else {
      previous.text += char
      previous.x = Math.min(previous.x, rect.left - origin.left)
    }
  }
  return rows
}

const raster = (root: HTMLElement, label: HTMLElement, word: string, ticker: boolean) => {
  const style = getComputedStyle(label)
  const size = Number.parseFloat(style.fontSize)
  const width = root.clientWidth
  const height = root.clientHeight
  const tile = root.ownerDocument.createElement('canvas')

  if (!word.trim() || word.length > 512 || width * height > 4_000_000) return
  const context = tile.getContext('2d', { willReadFrequently: true })

  if (!context) return
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`

  context.font = font
  const extent = ticker ? Math.ceil(context.measureText(word).width + size) : width

  if (extent * height > 4_000_000 || extent > 16384) return
  tile.width = extent
  tile.height = height
  context.font = font
  if ('letterSpacing' in context && style.letterSpacing !== 'normal') context.letterSpacing = style.letterSpacing
  const metrics = context.measureText(word)
  const correction = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
  const rows = ticker ? [] : textRows(label, word, root.getBoundingClientRect())

  if (rows.length) {
    for (const row of rows) context.fillText(row.text, row.x, row.y + correction)
  } else {
    context.textAlign = 'center'
    context.fillText(word, extent / 2, height / 2 + correction, extent)
  }
  const mask = maskFrom(context, extent, height)

  if (!mask) return
  const gap = Math.max(1.7, Math.min(size / 21, 9))
  const layout = layoutDotShape(mask, { width: extent, height }, { gap })

  return { ...layout, extent }
}

/** The label remains the accessible, selectable source. All sampling is done at layout time. */
export const bindDotLettering = (root: HTMLElement) => {
  const label = root.querySelector<HTMLElement>(':scope > [data-dot-word]')

  if (!label) return empty
  const kind = root.dataset.slot
  const ticker = kind === 'dot-ticker'
  const magnet = kind === 'dot-magnet'
  const scramble = kind === 'dot-scramble'
  const counter = kind === 'dot-counter'
  const random = createDotRandom(27)
  let dots: DotShapeDot[] = []
  let age = 0
  let gap = 4
  let extent = 1
  let shift = 0
  let paused = false
  let last = ''
  let pointer: { x: number; y: number } | undefined
  let down = false
  const abort = new AbortController()
  const options = { signal: abort.signal }

  const layer = createDotLayer(
    root,
    {
      layout(width, height) {
        const value = label.textContent
        const layout = raster(root, label, value, ticker)

        if (!layout?.points.length) {
          delete root.dataset.dots
          dots = []
          return
        }
        const key = JSON.stringify([value, getComputedStyle(label).fontFamily])
        const changed = key !== last
        const start = counter ? '0' : root.dataset.from
        const previous = !last && start ? raster(root, label, start, false) : undefined
        const origin = previous?.points.map(({ x, y }) => ({ x, y, opacity: 1 })) ?? dots

        extent = layout.extent
        gap = layout.gap
        dots = gatherDotShape(layout.points, origin, { width, height }, random)
        for (const dot of dots) {
          if (scramble) {
            dot.fromX = Math.floor(dot.homeX / gap + random() * 9 - 4) * gap
            dot.fromY = Math.floor((random() * height) / gap) * gap
            dot.delay = (dot.homeX / width) * 0.68
            dot.opacity = 0.7
          } else if (kind === 'dot-page-transition') {
            const sweep = root.dataset.sweep
            if (sweep === 'across') dot.delay = (dot.homeX / width) * 0.6
            if (sweep === 'up') dot.delay = (1 - dot.homeY / height) * 0.48
            if (sweep === 'center') dot.delay = Math.abs(dot.homeX / width - 0.5) * 1.2
          } else if (kind === 'dot-typography') dot.delay = (dot.homeY / height) * 0.5
          else if (counter) dot.delay *= 0.4
        }
        last = key
        if (changed) age = 0
      },
      draw({ color, width, height, still, elapsed }, batch) {
        if (!dots.length) return 'rest'
        markDots(root, 'live')
        const ink = color('ui-dot-tone')
        const rate = Math.min(2, Math.max(0.25, Number(root.dataset.speed) || 1))
        const active = !still && pointer
        const settle = still ? 1 : 1 - Math.exp(-elapsed * 12)

        age = still || ticker ? 2 : age + elapsed * 2.6
        if (ticker && !paused && !still) shift = (shift + elapsed * rate * height * 1.12) % extent
        let moving = age < 1.8
        for (const dot of dots) {
          moveDotShapeDot(dot, age)
          if (ticker) {
            const first = dot.x - shift
            for (let x = first; x < width; x += extent) {
              if (x >= 0) batch.add(ink, 1, x, dot.y, gap * 0.38)
            }
            continue
          }
          if (magnet) {
            const dx = active ? dot.homeX - active.x : 0
            const dy = active ? dot.homeY - active.y : 0
            const distance = Math.hypot(dx, dy) || 1
            const force = active ? pushDotShape(distance) * (down ? 1.9 : -0.42) : 0

            dot.pushX += ((dx / distance) * force - dot.pushX) * settle
            dot.pushY += ((dy / distance) * force - dot.pushY) * settle
            if (active || Math.abs(dot.pushX) + Math.abs(dot.pushY) > 0.1) moving = true
          }
          let y = dot.y + dot.pushY
          if (scramble && age < dot.delay) y = (dot.y + Math.floor(age * 14) * gap * 3) % height
          batch.add(ink, dot.opacity, dot.x + dot.pushX, y, gap * 0.43)
        }
        if (ticker && !paused && !still) return 'drift'
        return moving ? 'move' : 'rest'
      }
    },
    { bleed: magnet ? 0.14 : 0, ripple: { area: root } }
  )

  if (!layer) return empty
  const reset = () => {
    pointer = undefined
    down = false
    paused = false
    layer.wake()
  }
  const move = (event: PointerEvent) => {
    if (event.pointerType === 'touch' && !down) return
    const box = root.getBoundingClientRect()

    pointer = { x: event.clientX - box.left, y: event.clientY - box.top }
    layer.wake()
  }

  if (ticker) {
    root.addEventListener(
      'pointerenter',
      () => {
        paused = true
      },
      options
    )
    root.addEventListener('pointerleave', reset, options)
  }
  if (magnet) {
    root.addEventListener('pointermove', move, options)
    root.addEventListener(
      'pointerdown',
      event => {
        down = true
        move(event)
      },
      options
    )
    for (const name of ['pointerup', 'pointerleave', 'pointercancel']) root.addEventListener(name, reset, options)
  }
  // New text may load more font faces; the font listener lays the letters out again once they arrive.
  const observer = new MutationObserver(layer.refresh)

  observer.observe(label, { childList: true, subtree: true, characterData: true })
  observer.observe(root, { attributeFilter: ['data-from', 'style', 'class'] })
  const unwatchFonts = watchDotFonts(root, layer.refresh)
  return () => {
    unwatchFonts()
    observer.disconnect()
    abort.abort()
    layer.destroy()
    delete root.dataset.dots
  }
}
