import {
  createLumenTimerController,
  type LumenTimerController,
  type LumenTimerOptions,
  resolveLumenTimerAnnounce,
  resolveLumenTimerFormat,
  resolveLumenTimerMode
} from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenTimerController>()

/** Reads the options the Timer component serialized; the core controller validates them again. */
const readOptions = (root: HTMLElement): LumenTimerOptions => {
  const instant = root.dataset.uiTimerInstant

  return {
    announce: resolveLumenTimerAnnounce(root.dataset.uiTimerAnnounce),
    completeLabel: root.dataset.uiTimerCompleteLabel,
    format: resolveLumenTimerFormat(root.dataset.uiTimerFormat),
    from: instant,
    locale: root.dataset.uiTimerLocale,
    mode: resolveLumenTimerMode(root.dataset.uiTimerMode),
    to: instant,
    units: root.dataset.uiTimerUnits
  }
}

/** Starts ticking rendered Timer markup; React and Elements own their own instances. */
export const initTimers = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-timer]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-timer')) continue

    controllers.set(root, createLumenTimerController(root, readOptions(root)))
  }
}

export const cleanupTimers = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initTimers, cleanup: cleanupTimers }
