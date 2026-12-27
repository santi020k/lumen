/** Enhance slotted controls without replacing their native keyboard or focus behavior. */
export const bindDotEditor = (root: HTMLElement) => {
  const abort = new AbortController()
  const { signal } = abort
  const slot = root.dataset.slot
  const items = () =>
    Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]')).filter(item => item.offsetWidth)
  const change = (type: string, detail: unknown) =>
    root.dispatchEvent(new CustomEvent(`ui:${type}`, { bubbles: true, detail }))
  const update = () => {
    const input = root.querySelector('input')
    if (slot === 'gradient-editor') {
      const colors = Array.from(root.querySelectorAll<HTMLInputElement>('input[type=color]'), item => item.value)
      if (colors.length > 1)
        root.style.setProperty('--ui-gradient-preview', `linear-gradient(90deg,${colors.join(',')})`)
    } else if (slot === 'preset-gallery' && input) {
      const search = input.value.trim().toLowerCase()
      for (const item of root.querySelectorAll<HTMLElement>('[data-preset]'))
        item.hidden = !(item.textContent ?? '').toLowerCase().includes(search)
    } else if (input && input.type === 'range') {
      const min = Number(input.min) || 0
      const fraction = (input.valueAsNumber - min) / Math.max(0.001, Number(input.max || 100) - min)
      root.style.setProperty('--ui-position', `${100 * fraction}%`)
    }
  }
  update()
  root.addEventListener('input', update, { signal })
  root.addEventListener(
    'keydown',
    event => {
      const target = event.target
      if (!(target instanceof HTMLElement) || !target.matches('button,a')) return
      const list = items(),
        index = list.indexOf(target)
      if (index < 0) return
      const delta = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
      if (!delta && event.key !== 'Home' && event.key !== 'End') return
      event.preventDefault()
      if (event.altKey && target.hasAttribute('data-scene')) {
        change('timeline-reorder', { from: Number(target.dataset.scene), to: Number(target.dataset.scene) + delta })
        return
      }
      let next = (index + list.length + delta) % list.length
      if (event.key === 'Home') next = 0
      if (event.key === 'End') next = list.length - 1
      list[next]?.focus()
    },
    { signal }
  )
  if (slot === 'animation-timeline') {
    let drag: HTMLElement | undefined
    let start = 0
    root.addEventListener(
      'pointerdown',
      event => {
        if (!(event.target instanceof Element) || !event.isPrimary) return
        drag = event.target.closest<HTMLElement>('[data-scene]') ?? undefined
        start = event.clientX
      },
      { signal }
    )
    root.addEventListener(
      'pointermove',
      event => {
        if (drag && Math.abs(event.clientX - start) > 8) {
          drag.setPointerCapture(event.pointerId)
          drag.style.translate = `${event.clientX - start}px`
        }
      },
      { signal }
    )
    const reset = () => {
      if (drag) drag.style.removeProperty('translate')
      drag = undefined
    }
    root.addEventListener('pointercancel', reset, { signal })
    root.addEventListener(
      'pointerup',
      event => {
        const source = drag
        reset()
        const destination = document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>('[data-scene]')
        if (source && destination && source !== destination && root.contains(destination)) {
          change('timeline-reorder', { from: Number(source.dataset.scene), to: Number(destination.dataset.scene) })
        }
      },
      { signal }
    )
  }
  return () => {
    abort.abort()
  }
}
