import { createDotLayer } from './dot-engine.js'

interface Star {
  element: HTMLElement
  x: number
  y: number
  group: number
  parent?: Star
}

interface Zone {
  x: number
  y: number
  width: number
  height: number
}

// Split the longest side by group weight, leaving room for the smaller clusters.
const arrange = (clusters: HTMLElement[][], zone: Zone, stars: Star[], offset = 0): void => {
  const { width, height, x, y } = zone
  const first = clusters[0]

  if (!first) return
  if (clusters.length > 1) {
    const weight = (list: HTMLElement[][]) => list.reduce((sum, group) => sum + group.length + 5, 0)
    const total = weight(clusters)
    let split = 1

    while (split < clusters.length - 1 && weight(clusters.slice(0, split)) < total * 0.42) split++

    const a = clusters.slice(0, split)
    const b = clusters.slice(split)
    const ratio = weight(a) / total

    if (width > height) {
      arrange(a, { ...zone, width: width * ratio }, stars, offset)
      arrange(b, { ...zone, x: x + width * ratio, width: width * (1 - ratio) }, stars, offset + split)
    } else {
      arrange(a, { ...zone, height: height * ratio }, stars, offset)
      arrange(b, { ...zone, y: y + height * ratio, height: height * (1 - ratio) }, stars, offset + split)
    }
    return
  }

  const nearby: Star[] = []

  for (const [index, element] of first.entries()) {
    const radius = Math.sqrt(index / first.length) * 0.46
    const angle = index * 2.39996 + offset
    const star: Star = {
      element,
      group: offset,
      x: x + width * 0.5 + radius * Math.max(0, width - 18) * Math.cos(angle),
      y: y + height * 0.5 + radius * Math.max(0, height - 18) * Math.sin(angle)
    }
    let nearest = Number.POSITIVE_INFINITY

    for (const candidate of nearby.slice(-32)) {
      const distance = Math.hypot(candidate.x - star.x, candidate.y - star.y)

      if (distance < nearest) {
        nearest = distance
        star.parent = candidate
      }
    }
    element.style.setProperty('--ui-star-x', `${star.x}px`)
    element.style.setProperty('--ui-star-y', `${star.y}px`)
    element.style.setProperty('--ui-star-index', String(offset % 5))
    stars.push(star)
    nearby.push(star)
  }
}

export const bindDotConstellation = (root: HTMLElement) => {
  const abort = new AbortController()
  const options = { signal: abort.signal }
  let stars: Star[] = []
  let active: Star | undefined

  const layer = createDotLayer(root, {
    layout: (width, height) => {
      const groups = new Map<string, HTMLElement[]>()

      for (const item of root.querySelectorAll<HTMLElement>(':scope > [data-dot-group]:not([hidden])')) {
        const category = item.dataset.dotGroup ?? ''
        const name = groups.size < 63 || groups.has(category) ? category : ''
        const group = groups.get(name) ?? []

        group.push(item)
        groups.set(name, group)
      }

      const previous = active?.element

      stars = []
      arrange([...groups.values()], { x: 0, y: 0, width, height }, stars)
      active = stars.find(star => star.element === previous)
      root.setAttribute('data-constellation', '')
    },
    draw: ({ context, color }, batch) => {
      context.strokeStyle = color('ui-dot-tone')
      context.lineWidth = 1
      for (const star of stars) {
        const highlighted = active && active.group === star.group

        if (star.parent) {
          context.globalAlpha = highlighted ? 0.44 : 0.16
          context.beginPath()
          context.moveTo(star.parent.x, star.parent.y)
          context.lineTo(star.x, star.y)
          context.stroke()
        }
        if (star === active) batch.add(color('ui-dot-tone'), 0.15, star.x, star.y, 20)
      }
      context.globalAlpha = 1
      return 'rest'
    }
  })

  if (!layer) return () => undefined

  const activate = (event: Event) => {
    const item = event.target instanceof Element ? event.target.closest('[data-dot-group]') : null

    active = stars.find(star => star.element === item)
    layer.wake()
  }
  const leave = () => {
    active = undefined
    layer.wake()
  }

  root.addEventListener('pointerover', activate, options)
  root.addEventListener('focusin', activate, options)
  root.addEventListener('pointerleave', leave, options)
  root.addEventListener('focusout', leave, options)
  root.addEventListener(
    'keydown',
    event => {
      let step = 0

      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') step = -1
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') step = 1
      const index = stars.findIndex(star => star.element === event.target)

      if (!step || index < 0 || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      stars[(index + step + stars.length) % stars.length]?.element.focus()
    },
    options
  )

  const observer = new MutationObserver(layer.refresh)

  observer.observe(root, { attributeFilter: ['hidden', 'data-dot-group'], subtree: true, childList: true })

  return () => {
    abort.abort()
    observer.disconnect()
    root.removeAttribute('data-constellation')
    for (const { element } of stars) {
      for (const property of ['--ui-star-x', '--ui-star-y', '--ui-star-index']) element.style.removeProperty(property)
    }
    layer.destroy()
  }
}
