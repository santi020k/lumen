import { createLumenMessageScrollerController, type LumenMessageScrollerController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const enhanced = new Map<HTMLElement, LumenMessageScrollerController>()
const defaultThreshold = 32

/** Read `scroll-threshold`, falling back to the default for missing, non-numeric or negative values. */
export const readScrollThreshold = (root: Element): number => {
  const raw = root.getAttribute('scroll-threshold')

  if (raw === null || raw.trim() === '') return defaultThreshold

  const value = Number(raw)

  return Number.isFinite(value) && value >= 0 ? value : defaultThreshold
}

const cleanupMessageFeeds = (): void => {
  for (const controller of enhanced.values()) controller.destroy()

  enhanced.clear()
}

const initMessageFeeds = (scope: ParentNode): void => {
  for (const [root, controller] of enhanced) {
    if (!root.isConnected) {
      controller.destroy()

      enhanced.delete(root)
    }
  }

  for (const root of queryScope(scope, '[data-ui-message-scroller]')) {
    if (enhanced.has(root)) continue

    enhanced.set(root, createLumenMessageScrollerController(root, { threshold: readScrollThreshold(root) }))
  }
}

export const runtimeController = { init: initMessageFeeds, cleanup: cleanupMessageFeeds }
