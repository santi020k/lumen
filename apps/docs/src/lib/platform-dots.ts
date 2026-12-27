const shapeSelector = '[data-slot="dot-shape"]'

/** The dots may still wait in their template, so a mark chosen before they show is there when they do. */
const findShape = (root: HTMLElement): Element | null | undefined =>
  root.querySelector(shapeSelector) ?? root.querySelector('template')?.content.querySelector(shapeSelector)

/** Use the same SVG as the list, including when the first mark is still in the deferred template. */
const copyMark = (root: HTMLElement, step: Element): void => {
  const mark = step.querySelector('svg')
  const shape = findShape(root)

  if (mark && shape) shape.querySelector(':scope > svg')?.replaceWith(shape.ownerDocument.importNode(mark, true))
}

/** Marks one platform as the one being read and sends the dots to its mark. */
export const selectPlatform = (root: HTMLElement, step: HTMLElement): void => {
  if (step.hasAttribute('data-active')) return

  for (const other of root.querySelectorAll('[data-platform-step][data-active]')) other.removeAttribute('data-active')

  step.setAttribute('data-active', '')

  copyMark(root, step)
}

/** Follows the platform crossing the middle of the screen. Returns a function that stops following. */
export const watchPlatformDots = (root: HTMLElement): (() => void) => {
  const active = root.querySelector('[data-platform-step][data-active]')

  if (active) copyMark(root, active)

  const observer = new IntersectionObserver(
    entries => {
      for (const { isIntersecting, target } of entries)
        if (isIntersecting && target instanceof HTMLElement) selectPlatform(root, target)
    },
    { rootMargin: '-50% 0px -50% 0px' }
  )

  for (const step of root.querySelectorAll('[data-platform-step]')) observer.observe(step)

  return () => {
    observer.disconnect()
  }
}
