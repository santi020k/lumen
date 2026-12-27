/**
 * Dot components that sit below the fold. Their markup waits in a `<template>`, so neither the canvas
 * nor the drawing code loads until the reader gets near.
 */
const templateSelector = 'template[data-deferred-dots]'
const stillSelector = '[data-dots-still]'

interface PrimitivesWindow extends Window {
  LumenInitUiPrimitives?: (scope: ParentNode) => Promise<void>
}

const isStill = (root: Document): boolean =>
  root.documentElement.dataset.uiMotion === 'reduce' ||
  (root.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false)

/** Resolves once the picture the reader can see has loaded or failed, so its colors can be read. */
const pictureLoaded = async (surface: HTMLElement): Promise<void> => {
  const pictures = [...surface.querySelectorAll('img')]
  const shown = pictures.find(picture => getComputedStyle(picture).display !== 'none')

  if (!shown || shown.complete) return

  await new Promise<void>(resolve => {
    shown.addEventListener(
      'load',
      () => {
        resolve()
      },
      { once: true }
    )
    shown.addEventListener(
      'error',
      () => {
        resolve()
      },
      { once: true }
    )
  })
}

/** Keeps a surface loose until it's on screen and its picture has arrived. */
const settleInView = (surface: HTMLElement): void => {
  const settle = async (): Promise<void> => {
    await pictureLoaded(surface)

    surface.dataset.status = 'ready'
  }

  const observer = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting)) return

      observer.disconnect()

      settle().catch(reportError)
    },
    { threshold: 0.35 }
  )

  observer.observe(surface)
}

const drawDots = async (host: HTMLElement, surface: HTMLElement | null): Promise<void> => {
  try {
    await (window as PrimitivesWindow).LumenInitUiPrimitives?.(host)
  } catch (error) {
    // Without the drawing code a loose surface would hide its content for good.
    if (surface) surface.dataset.status = 'ready'

    throw error
  }

  if (surface) settleInView(surface)
}

/**
 * Puts the waiting dots in place of their still version. A DotSurface takes the still version in as
 * its content instead, and is left out when motion is reduced, because the content already shows.
 */
export const showDeferredDots = (template: HTMLTemplateElement): void => {
  const host = template.parentElement

  if (!host) return

  const still = host.querySelector<HTMLElement>(`:scope > ${stillSelector}`)
  const dots = template.content.cloneNode(true) as DocumentFragment
  const surface = dots.querySelector<HTMLElement>('[data-slot="dot-surface"]')

  if (surface && still) {
    if (isStill(host.ownerDocument)) {
      template.remove()

      return
    }

    still.before(surface)

    surface.querySelector('[data-slot="dot-surface-content"]')?.append(still)

    template.remove()
  } else {
    still?.remove()

    template.replaceWith(dots)
  }

  drawDots(host, surface).catch(reportError)
}

/** Watches every waiting template in the page. Returns a function that stops watching. */
export const watchDeferredDots = (root: ParentNode): (() => void) => {
  const observers = [...root.querySelectorAll<HTMLTemplateElement>(templateSelector)].flatMap(template => {
    const { parentElement } = template

    if (!parentElement) return []

    const observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting)) return

        observer.disconnect()

        showDeferredDots(template)
      },
      { rootMargin: template.dataset.deferredDots || '0px' }
    )

    observer.observe(parentElement)

    return [observer]
  })

  return () => {
    for (const observer of observers) observer.disconnect()
  }
}
