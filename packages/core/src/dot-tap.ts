/** Observe completed single-finger taps without capturing the pointer or blocking native scrolling. */
export const watchDotTap = (area: HTMLElement, tap: (event: PointerEvent) => void): (() => void) => {
  const abort = new AbortController()
  const options = { passive: true, signal: abort.signal }
  let start: PointerEvent | undefined
  const reset = () => {
    start = undefined
  }
  const track = (event: PointerEvent) => {
    if (!start || start.pointerId !== event.pointerId) return
    if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 12) reset()
  }

  area.addEventListener(
    'pointerdown',
    event => {
      start = event.pointerType === 'touch' && event.isPrimary ? event : undefined
    },
    options
  )
  area.addEventListener('pointermove', track, options)
  area.addEventListener('pointercancel', reset, options)
  area.addEventListener(
    'pointerup',
    event => {
      track(event)
      if (start?.pointerId === event.pointerId) tap(event)
      reset()
    },
    options
  )

  return () => {
    abort.abort()
  }
}
