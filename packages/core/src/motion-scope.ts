/** Follow the same inheritance path as the motion tokens, including slots and shadow hosts. */
export const motionParent = (element: Element): Element | null => {
  if (element.assignedSlot) return element.assignedSlot
  if (element.parentElement) return element.parentElement

  const root = element.getRootNode()
  const Shadow = element.ownerDocument.defaultView?.ShadowRoot

  return Shadow && root instanceof Shadow ? root.host : null
}

export const hasReducedMotionScope = (element: Element): boolean => {
  for (let current: Element | null = element; current; current = motionParent(current)) {
    if (current.getAttribute('data-ui-motion') === 'reduce') return true
  }

  return false
}

/** The reduced-motion query, or undefined where the window has no matchMedia, as in some test DOMs. */
export const getReducedMotionPreference = (view: Window | null | undefined): MediaQueryList | undefined => {
  if (typeof view?.matchMedia !== 'function') return undefined

  try {
    return view.matchMedia('(prefers-reduced-motion: reduce)')
  } catch {
    return undefined
  }
}

export const observeMotionPath = (observer: MutationObserver, element: Element): void => {
  observer.disconnect()

  for (let current: Element | null = element; current; current = motionParent(current)) {
    observer.observe(current, { attributeFilter: ['data-ui-motion'], attributes: true })
  }
}

/**
 * Calls `onReduce` when the user preference turns to reduced motion, or when the element or any
 * motion ancestor (through slots and shadow hosts) gains `data-ui-motion="reduce"`.
 * Returns a disposer. Missing `matchMedia` or `MutationObserver` only drops that signal.
 */
export const watchReducedMotion = (element: Element, onReduce: () => void): (() => void) => {
  const view = element.ownerDocument.defaultView
  const preference = getReducedMotionPreference(view)

  const onPreferenceChange = (event: MediaQueryListEvent): void => {
    if (event.matches) onReduce()
  }

  // Some test DOMs and embedded views return a query without event support.
  const listening = preference && typeof preference.addEventListener === 'function' ? preference : undefined

  listening?.addEventListener('change', onPreferenceChange)

  const Observer = view?.MutationObserver
  // Animations are short, so the path is read at start and again after each observed change.
  const observer = Observer
    ? new Observer((_records, self) => {
        observeMotionPath(self, element)

        if (hasReducedMotionScope(element)) onReduce()
      })
    : undefined

  if (observer) observeMotionPath(observer, element)

  return () => {
    observer?.disconnect()

    listening?.removeEventListener('change', onPreferenceChange)
  }
}
