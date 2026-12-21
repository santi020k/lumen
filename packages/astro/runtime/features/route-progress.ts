import {
  createLumenRouteProgressController,
  type LumenRouteProgressController,
  resolveLumenRouteProgressDelay
} from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const selector = '[data-ui-route-progress]'
const controllers = new Map<HTMLElement, LumenRouteProgressController>()
const boundDocuments = new WeakSet<Document>()
let navigating = false
const followsTransitions = (root: HTMLElement): boolean => root.hasAttribute('data-astro-transitions')

/** Controllers addressed by a programmatic event: the targeted root, or every bar on the page. */
const addressed = (event: Event): LumenRouteProgressController[] => {
  const target = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>(selector) : null
  const controller = target ? controllers.get(target) : undefined

  return controller ? [controller] : [...controllers.values()]
}

/** Create controllers for new bars and drop those whose bar left the document. */
const enhance = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, selector)) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-route-progress')) continue

    const delay = resolveLumenRouteProgressDelay(root.dataset.delay)
    const controller = createLumenRouteProgressController(root, { delay })

    controllers.set(root, controller)

    // A bar that appears mid-navigation has already waited out the delay on the previous page.
    if (navigating && followsTransitions(root)) controller.start({ immediate: true })
  }
}

/**
 * Navigation listeners live for the whole document: the loader cleans controllers up on
 * `astro:before-swap`, but the navigation that started before the swap must keep its bar running.
 */
const bindDocument = (owner: Document): void => {
  if (boundDocuments.has(owner)) return

  boundDocuments.add(owner)

  owner.addEventListener('astro:before-preparation', () => {
    navigating = true

    for (const [root, controller] of controllers) if (followsTransitions(root)) controller.start()
  })

  // The swapped page may bring a new bar, or keep a persisted one whose controller was cleaned up.
  owner.addEventListener('astro:after-swap', () => {
    enhance(owner)
  })

  owner.addEventListener('astro:page-load', () => {
    navigating = false

    for (const [root, controller] of controllers) if (followsTransitions(root)) controller.done()
  })

  owner.addEventListener('ui:route-progress-start', event => {
    for (const controller of addressed(event)) controller.start()
  })

  owner.addEventListener('ui:route-progress-done', event => {
    for (const controller of addressed(event)) controller.done()
  })
}

/** Enhance rendered RouteProgress markup; React and Elements own their own instances. */
export const initRouteProgress = (scope: ParentNode): void => {
  for (const root of queryScope(scope, selector)) bindDocument(root.ownerDocument)

  enhance(scope)
}

export const cleanupRouteProgress = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initRouteProgress, cleanup: cleanupRouteProgress }
