import { drawingCells, drawingPath, type LumenDotDrawingChangeDetail, lumenDotDrawingChangeEvent } from './dot-cells.js'
import { createDotLayer } from './dot-engine.js'

const grid = 36
const key = (x: number, y: number) => x.toString(grid) + y.toString(grid)
const bound = (n: number) => Math.min(grid - 1, Math.max(0, Math.floor(n)))

export const bindDotDrawing = (root: HTMLElement) => {
  let cells = drawingCells(root.dataset.value ?? '')
  let x = 17
  let y = 17
  let pointer: number | undefined
  let erase = false
  const abort = new AbortController()
  const options = { signal: abort.signal }
  const layer = createDotLayer(root, {
    layout: () => undefined,
    draw: ({ width, height, color, context }, dots) => {
      const size = Math.min(width, height) / grid
      const stretch = root.hasAttribute('data-dot-stretch')
      const stepX = stretch ? width / grid : size
      const stepY = stretch ? height / grid : size
      const left = (width - stepX * grid) / 2
      const top = (height - stepY * grid) / 2

      for (let j = 0; j < grid; j++) {
        for (let i = 0; i < grid; i++) {
          const active = cells.has(key(i, j))

          dots.add(
            color(active ? 'ui-dot-tone' : 'ink-muted'),
            active ? 1 : 0.32,
            left + (i + 0.5) * stepX,
            top + (j + 0.5) * stepY,
            active ? size * 0.44 : Math.min(1.2, size * 0.15)
          )
        }
      }
      if (root.matches(':focus-visible')) {
        context.strokeStyle = color('ink')
        context.strokeRect(left + x * stepX, top + y * stepY, stepX, stepY)
      }

      return 'rest'
    }
  })

  if (!layer) return () => undefined

  const commit = () => {
    const value = [...cells].join('')

    if (value === (root.dataset.value ?? '')) return
    root.dataset.value = value
    root.dispatchEvent(
      new CustomEvent<LumenDotDrawingChangeDetail>(lumenDotDrawingChangeEvent, {
        bubbles: true,
        composed: true,
        detail: { value, path: drawingPath(cells) }
      })
    )
  }

  const put = (cell: string) => {
    if (erase) cells.delete(cell)
    else cells.add(cell)
  }

  const paint = (event: PointerEvent, start: boolean) => {
    const box = root.getBoundingClientRect()
    const side = Math.min(box.width, box.height)

    if (!side) return
    const stretch = root.hasAttribute('data-dot-stretch')
    const width = stretch ? box.width : side
    const height = stretch ? box.height : side
    const nextX = bound(((event.clientX - box.left - (box.width - width) / 2) * grid) / width)
    const nextY = bound(((event.clientY - box.top - (box.height - height) / 2) * grid) / height)
    const steps = start ? 1 : Math.max(Math.abs(nextX - x), Math.abs(nextY - y))

    if (start)
      erase = root.dataset.brush === 'erase' || (root.dataset.brush !== 'paint' && cells.has(key(nextX, nextY)))

    for (let i = 1; i <= steps; i++) {
      put(key(Math.round(x + ((nextX - x) * i) / steps), Math.round(y + ((nextY - y) * i) / steps)))
    }

    x = nextX
    y = nextY
    layer.wake()
  }

  root.addEventListener(
    'pointerdown',
    event => {
      if (pointer !== undefined || event.button !== 0) return
      pointer = event.pointerId
      root.setPointerCapture(pointer)
      paint(event, true)
    },
    options
  )
  root.addEventListener(
    'pointermove',
    event => {
      if (event.pointerId === pointer) paint(event, false)
    },
    options
  )
  root.addEventListener(
    'lostpointercapture',
    event => {
      if (event.pointerId !== pointer) return
      pointer = undefined
      commit()
    },
    options
  )
  root.addEventListener(
    'keydown',
    event => {
      if (event.altKey || event.metaKey || event.ctrlKey || pointer !== undefined) return

      switch (event.key) {
        case 'ArrowLeft':
          x = bound(x - 1)
          break
        case 'ArrowRight':
          x = bound(x + 1)
          break
        case 'ArrowUp':
          y = bound(y - 1)
          break
        case 'ArrowDown':
          y = bound(y + 1)
          break
        case 'Delete':
          cells.clear()
          break
        case ' ':
        case 'Enter':
          erase = cells.has(key(x, y))
          put(key(x, y))
          break
        default:
          return
      }

      event.preventDefault()
      if (event.shiftKey && event.key.startsWith('Arrow')) cells.add(key(x, y))
      layer.wake()
      commit()
    },
    options
  )
  root.addEventListener('focus', layer.wake, options)
  root.addEventListener('blur', layer.wake, options)

  const observer = new MutationObserver(() => {
    cells = drawingCells(root.dataset.value ?? '')
    layer.wake()
  })

  observer.observe(root, { attributeFilter: ['data-value'] })
  return () => {
    abort.abort()
    observer.disconnect()
    layer.destroy()
  }
}
