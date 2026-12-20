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
