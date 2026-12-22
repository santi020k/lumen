import {
  getFocusable,
  getPanel,
  nextAnchorName,
  setOpen,
  shouldRestorePanelFocus,
  supportsAnchoredPopovers
} from '../panels.js'
import { getScopeActiveElement } from '../relationships.js'
import { queryScope } from '../scope.js'
import type { LumenRuntimeController } from '../types.js'

import { getLoopedIndex, shouldIgnoreKeydown } from './shared.js'

const disclosureSelector = '[data-ui-popover], [data-ui-dropdown-menu], [data-ui-hover-card]'
const interactiveTriggerSelector = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'
const boundDisclosures = new WeakSet<HTMLElement>()
const isNestedMenuEvent = (panel: HTMLElement, event: Event): boolean =>
  panel.matches('[role="menu"]') && event.target instanceof Element && event.target.closest('[role="menu"]') !== panel
const getDisclosureItems = (panel: HTMLElement): HTMLElement[] =>
  getFocusable(panel).filter(item => !panel.matches('[role="menu"]') || item.closest('[role="menu"]') === panel)

const resolveDisclosureTrigger = (root: HTMLElement): HTMLElement | null => {
  const wrapper = root.querySelector<HTMLElement>('[data-ui-trigger]')

  if (!wrapper) return null

  if (wrapper.matches(interactiveTriggerSelector)) return wrapper

  return getFocusable(wrapper)[0] ?? wrapper.querySelector<HTMLElement>(interactiveTriggerSelector) ?? wrapper
}

const getDisclosurePanel = (root: HTMLElement, trigger: HTMLElement): HTMLElement | null => {
  const wrapper = root.querySelector<HTMLElement>('[data-ui-trigger]')

  if (wrapper && wrapper !== trigger) {
    const candidate = (trigger.hasAttribute('aria-controls') ? getPanel(trigger) : null) ?? getPanel(wrapper)

    if (candidate?.hasAttribute('data-ui-panel')) return candidate

    return (
      Array.from(root.querySelectorAll<HTMLElement>('[data-ui-panel]')).find(
        panel => panel.closest(disclosureSelector) === root
      ) ?? candidate
    )
  }

  return getPanel(trigger)
}

const isBoundDisclosure = (root: HTMLElement): boolean => boundDisclosures.has(root)

export const isOpenDisclosure = (root: HTMLElement): boolean =>
  isBoundDisclosure(root) && resolveDisclosureTrigger(root)?.getAttribute('aria-expanded') === 'true'

export const focusDisclosureTrigger = (root: HTMLElement): void => {
  resolveDisclosureTrigger(root)?.focus({ preventScroll: true })
}

export const closeDisclosure = (root: HTMLElement): void => {
  const trigger = resolveDisclosureTrigger(root)

  if (!trigger) return

  const panel = getDisclosurePanel(root, trigger)

  if (!panel) return

  setOpen(trigger, panel, false)
}

const configureDisclosurePanel = (root: HTMLElement, trigger: HTMLElement, panel: HTMLElement): void => {
  const defaultHasPopup = root.hasAttribute('data-ui-popconfirm') ? 'dialog' : 'menu'

  trigger.setAttribute('aria-haspopup', trigger.getAttribute('aria-haspopup') ?? defaultHasPopup)

  if (panel.id && !trigger.hasAttribute('aria-controls')) trigger.setAttribute('aria-controls', panel.id)

  if (supportsAnchoredPopovers) {
    const anchorName = nextAnchorName()

    panel.hidden = false

    panel.setAttribute('popover', 'manual')

    trigger.style.setProperty('anchor-name', anchorName)

    panel.style.setProperty('position-anchor', anchorName)
  }
}

const hoverCardTimers = new Map<HTMLElement, ReturnType<typeof globalThis.setTimeout>>()

const clearHoverCardTimer = (root: HTMLElement): void => {
  globalThis.clearTimeout(hoverCardTimers.get(root))

  hoverCardTimers.delete(root)
}

export const cleanupHoverCardTimers = (): void => {
  for (const root of hoverCardTimers.keys()) clearHoverCardTimer(root)
}

// A hover card adopted into another document, such as an iframe, receives nodes from that document's
// realm, which `instanceof Node` against this realm rejects.
const isNodeTarget = (target: EventTarget | null): target is Node =>
  target !== null && 'nodeType' in target && typeof target.nodeType === 'number'

const bindHoverCardInteractions = (root: HTMLElement, trigger: HTMLElement, panel: HTMLElement): void => {
  const containsTarget = (target: EventTarget | null): boolean =>
    isNodeTarget(target) && (root.contains(target) || panel.contains(target))

  const open = (): void => {
    clearHoverCardTimer(root)

    if (!trigger.matches(':disabled, [aria-disabled="true"]')) setOpen(trigger, panel, true)
  }

  for (const region of root.contains(panel) ? [root] : [root, panel]) {
    region.addEventListener('mouseenter', open)

    region.addEventListener('mouseleave', event => {
      if (containsTarget(event.relatedTarget) || containsTarget(getScopeActiveElement(root))) return

      clearHoverCardTimer(root)

      hoverCardTimers.set(
        root,
        globalThis.setTimeout(() => {
          hoverCardTimers.delete(root)

          if (root.isConnected && !containsTarget(getScopeActiveElement(root))) setOpen(trigger, panel, false)
        }, 150)
      )
    })

    region.addEventListener('focusin', event => {
      clearHoverCardTimer(root)

      if (!containsTarget(event.relatedTarget)) open()
    })

    region.addEventListener('focusout', event => {
      if (containsTarget(event.relatedTarget)) return

      clearHoverCardTimer(root)

      setOpen(trigger, panel, false)
    })
  }
}

const bindDisclosures = (root: HTMLElement): void => {
  if (root.closest('[data-ui-owner]')) return

  const trigger = resolveDisclosureTrigger(root)

  if (!trigger) return

  const panel = getDisclosurePanel(root, trigger)

  if (!panel || trigger.dataset.uiBound === 'true') return

  trigger.dataset.uiBound = 'true'

  boundDisclosures.add(root)

  configureDisclosurePanel(root, trigger, panel)

  setOpen(trigger, panel, trigger.getAttribute('aria-expanded') === 'true')

  trigger.addEventListener('click', event => {
    if (event.defaultPrevented || trigger.matches(':disabled, [aria-disabled="true"]')) return

    setOpen(trigger, panel, trigger.getAttribute('aria-expanded') !== 'true')
  })

  trigger.addEventListener('keydown', event => {
    if (shouldIgnoreKeydown(event)) return

    if (trigger.matches(':disabled, [aria-disabled="true"]')) return

    if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
      event.preventDefault()

      setOpen(trigger, panel, false)

      return
    }

    if (event.key !== 'ArrowDown' && event.key !== 'Enter' && event.key !== ' ') return

    event.preventDefault()

    setOpen(trigger, panel, true)

    getDisclosureItems(panel)[0]?.focus()
  })

  panel.addEventListener('keydown', event => {
    if (shouldIgnoreKeydown(event)) return

    if (isNestedMenuEvent(panel, event)) return

    if (event.key === 'Escape') {
      event.preventDefault()

      setOpen(trigger, panel, false)

      trigger.focus({ preventScroll: true })

      return
    }

    if (event.target instanceof Element && event.target.matches('input, textarea, [contenteditable="true"]')) return

    if (root.hasAttribute('data-ui-cascader')) return

    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return

    const items = getDisclosureItems(panel)

    if (!items.length) return

    event.preventDefault()

    const currentIndex = items.findIndex(item => item === getScopeActiveElement(panel))
    const nextItem = items[getLoopedIndex(event.key, Math.max(0, currentIndex), items.length, ['ArrowDown'])]

    nextItem?.focus()
  })

  if (root.hasAttribute('data-ui-dropdown-menu')) {
    panel.addEventListener('click', event => {
      const item = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="menuitem"]') : null

      if (event.defaultPrevented || !item || !panel.contains(item)) return

      if (panel.matches('[role="menu"]') && item.closest('[role="menu"]') !== panel) return

      if (item.matches(':disabled, [aria-disabled="true"]') || item.closest('[hidden], [inert]')) {
        event.preventDefault()

        return
      }

      const restoreFocus = shouldRestorePanelFocus(panel)

      setOpen(trigger, panel, false)

      if (restoreFocus) trigger.focus({ preventScroll: true })
    })
  }

  if (root.hasAttribute('data-ui-popconfirm')) {
    panel.addEventListener('click', event => {
      const action =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('[data-ui-popconfirm-cancel], [data-ui-popconfirm-confirm]')
          : null

      if (event.defaultPrevented || !action || !panel.contains(action)) return

      if (action.matches(':disabled, [aria-disabled="true"]') || action.closest('[hidden], [inert]')) {
        event.preventDefault()

        return
      }

      const eventName = action.hasAttribute('data-ui-popconfirm-confirm')
        ? 'ui:popconfirm-confirm'
        : 'ui:popconfirm-cancel'

      const customEvent = new CustomEvent(eventName, { bubbles: true, cancelable: true })

      if (!root.dispatchEvent(customEvent)) return

      const restoreFocus = shouldRestorePanelFocus(panel)

      setOpen(trigger, panel, false)

      if (restoreFocus) trigger.focus({ preventScroll: true })
    })
  }

  if (root.hasAttribute('data-ui-hover-card')) bindHoverCardInteractions(root, trigger, panel)
}

export const initDisclosures = (scope: ParentNode): void => {
  for (const root of queryScope(scope, disclosureSelector)) bindDisclosures(root)
}

export const runtimeController: LumenRuntimeController = {
  init: initDisclosures,
  cleanup: cleanupHoverCardTimers,
  outside: { selector: disclosureSelector, isOpen: isBoundDisclosure, close: closeDisclosure },
  escape: {
    selector: disclosureSelector,
    isOpen: isOpenDisclosure,
    close: root => {
      closeDisclosure(root)

      focusDisclosureTrigger(root)
    }
  }
}
