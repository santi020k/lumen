import { blockUnavailableButtonActivation } from './button-activation.js'
import type { ToastApi } from './features/toast.js'
import { runtimeFeatures } from './features.js'
import { reportLumenRuntimeError } from './report-error.js'
import { matchesScope } from './scope.js'
import type { LumenRuntimeController, LumenRuntimeFeature } from './types.js'

const loaded = new Map<LumenRuntimeFeature, LumenRuntimeController>()
const pending = new Map<LumenRuntimeFeature, Promise<LumenRuntimeController>>()
let navigation = 0
let nextToastId = 0
let toastReady = false

const lumenWindow = window as Window & {
  LumenInitUiPrimitives?: (scope?: ParentNode) => Promise<void>
  LumenToast?: ToastApi
}

const reportError = (error: unknown): void => {
  reportLumenRuntimeError(error, document)
}

const loadFeature = (feature: LumenRuntimeFeature): Promise<LumenRuntimeController> => {
  const current = pending.get(feature)

  if (current) return current

  const request = feature.load().catch((error: unknown) => {
    pending.delete(feature)

    throw error
  })

  pending.set(feature, request)

  return request
}

interface FeatureRequest {
  feature: LumenRuntimeFeature
  scope: ParentNode
}

const initializeFeatures = async (requests: readonly FeatureRequest[]): Promise<void> => {
  const revision = navigation

  const results = await Promise.allSettled(
    requests.map(async ({ feature, scope }) => {
      const controller = await loadFeature(feature)
      const dismissal = controller.outside || controller.escape ? await import('./dismissal.js') : undefined

      return { controller, dismissal, feature, scope }
    })
  )

  if (revision !== navigation) return

  const errors: unknown[] = []

  for (const result of results) {
    if (result.status === 'rejected') {
      errors.push(result.reason)

      continue
    }

    const { controller, dismissal, feature, scope } = result.value

    // One controller that throws during setup must not stop the remaining features from starting.
    try {
      dismissal?.bindDismissal(controller, scope)

      controller.init(scope)
      loaded.set(feature, controller)

      if (feature.name === 'toast') toastReady = true
    } catch (error) {
      errors.push(error)
    }
  }

  if (errors.length) throw new AggregateError(errors, 'Unable to load one or more Lumen controllers.')
}

/** Load only the behaviors needed by the current markup, in the established initialization order. */
export const initUiPrimitives = async (scope: ParentNode = document): Promise<void> => {
  const revision = navigation
  const features = runtimeFeatures.filter(feature => {
    const selector = feature.refreshSelector && loaded.has(feature) ? feature.refreshSelector : feature.selector
    return matchesScope(scope, selector)
  })

  await initializeFeatures(features.map(feature => ({ feature, scope })))

  if (revision === navigation) document.dispatchEvent(new CustomEvent('ui:ready', { detail: { scope } }))
}

const requestToast = async (perform: (api: ToastApi) => void): Promise<void> => {
  const feature = runtimeFeatures.find(candidate => candidate.name === 'toast')

  if (!feature) throw new Error('Lumen toast runtime is unavailable.')

  const revision = navigation
  const controller = await loadFeature(feature)

  if (revision !== navigation) return

  controller.init(document)

  loaded.set(feature, controller)

  toastReady = true

  const api = lumenWindow.LumenToast

  if (api) perform(api)
}

const createToastId = (): string => {
  let id = `ui-lazy-toast-${++nextToastId}`

  while (document.getElementById(id)) id = `ui-lazy-toast-${++nextToastId}`

  return id
}

const lazyToast: ToastApi = {
  create: detail => {
    const id = detail.id ?? createToastId()

    requestToast(api => api.create({ ...detail, id })).catch(reportError)

    return id
  },
  dismiss: id => {
    requestToast(api => {
      api.dismiss(id)
    }).catch(reportError)
  },
  update: (id, detail) => {
    requestToast(api => {
      api.update(id, detail)
    }).catch(reportError)
  }
}

const loadToastForEvent = (event: Event): void => {
  if (toastReady) return

  const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

  requestToast(() => {
    document.dispatchEvent(new CustomEvent<unknown>(event.type, { detail }))
  }).catch(reportError)
}

const replayedEvents = new WeakSet<Event>()

const replayAfterLoad = (event: MouseEvent | KeyboardEvent, trigger: HTMLElement, requests: FeatureRequest[]): void => {
  event.preventDefault()

  event.stopImmediatePropagation()

  const revision = navigation

  const replayWhenReady = async (): Promise<void> => {
    await initializeFeatures(requests)

    if (revision !== navigation || !trigger.isConnected) return

    const replay =
      event instanceof KeyboardEvent ? new KeyboardEvent(event.type, event) : new MouseEvent(event.type, event)

    replayedEvents.add(replay)

    trigger.dispatchEvent(replay)
  }

  replayWhenReady().catch(reportError)
}

const prepareInteraction = (event: MouseEvent | KeyboardEvent, trigger: HTMLElement): void => {
  if (trigger.closest('[data-ui-owner]')) return

  const needed = runtimeFeatures.flatMap(feature => {
    const scope =
      (feature.interactionRoot ? trigger.closest(feature.interactionRoot) : null) ?? trigger.closest(feature.selector)

    return scope ? [{ feature, scope }] : []
  })

  if (!needed.length) return

  if (needed.every(({ feature }) => loaded.has(feature))) {
    for (const { feature, scope } of needed) {
      try {
        loaded.get(feature)?.init(scope)
      } catch (error) {
        reportError(error)
      }
    }

    return
  }

  replayAfterLoad(event, trigger, needed)
}

const bindBeforeClick = (event: MouseEvent): void => {
  if (event.defaultPrevented || replayedEvents.has(event) || event.button !== 0) return

  if (!(event.target instanceof Element)) return

  // Native inputs and links retain their browser fallback while enhancement loads.
  const trigger = event.target.closest<HTMLElement>('button, [role="tab"], [role="button"]')

  if (trigger) prepareInteraction(event, trigger)
}

const bindBeforeKey = (event: KeyboardEvent): void => {
  if (event.defaultPrevented || event.isComposing || replayedEvents.has(event)) return

  if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(event.key)) return

  if (!(event.target instanceof HTMLElement)) return

  if (!event.target.matches('button, [role="tab"], [role="button"]')) return

  prepareInteraction(event, event.target)
}

export const installRuntime = (): void => {
  lumenWindow.LumenInitUiPrimitives = initUiPrimitives

  lumenWindow.LumenToast ??= lazyToast

  if (document.documentElement.dataset.uiPrimitivesGlobalBound !== 'true') {
    document.documentElement.dataset.uiPrimitivesGlobalBound = 'true'

    // Registered first, so a blocked click never loads or replays a controller.
    document.addEventListener('click', blockUnavailableButtonActivation, true)

    document.addEventListener('click', bindBeforeClick, true)

    document.addEventListener('keydown', bindBeforeKey, true)

    document.addEventListener('astro:before-swap', () => {
      navigation += 1

      for (const controller of loaded.values()) controller.cleanup?.()
    })

    for (const event of ['astro:page-load', 'astro:after-swap']) {
      document.addEventListener(event, () => {
        initUiPrimitives().catch(reportError)
      })
    }

    for (const event of ['ui:toast', 'ui:toast-update', 'ui:toast-dismiss']) {
      document.addEventListener(event, loadToastForEvent)
    }
  }

  initUiPrimitives().catch(reportError)
}
