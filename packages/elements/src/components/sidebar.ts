import {
  createLumenSidebarController,
  type LumenSidebarCollapseAttributes,
  type LumenSidebarController,
  type LumenSidebarTriggerAction,
  resolveLumenSidebarCollapse,
  resolveLumenSidebarTriggerAction,
  resolveLumenSidebarTriggerLabel
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { whenLumenChildrenParsed } from '../parse-ready.js'

export const lumenSidebarElementConfig = {
  attributeClasses: {
    collapse: { sheet: 'ui-sidebar--sheet' },
    glass: {
      strong: 'ui-sidebar--glass ui-glass-strong',
      subtle: 'ui-sidebar--glass ui-glass-subtle',
      true: 'ui-sidebar--glass'
    },
    variant: { unstyled: 'ui-sidebar--unstyled' }
  },
  baseClassName: 'ui-sidebar',
  defaults: { 'data-slot': 'sidebar' },
  // A custom element host has no implicit landmark, so it takes the role Astro and React's `<aside>` has.
  role: 'complementary',
  tagName: 'lumen-sidebar'
} as const satisfies LumenElementConfig

type SheetAttributeName = keyof LumenSidebarCollapseAttributes

/** Root attributes `collapse="sheet"` adds and removes again when the sidebar stops collapsing. */
const sheetAttributeNames: readonly SheetAttributeName[] = ['data-collapse', 'data-ui-sidebar', 'popover']

/**
 * App navigation rail, exposed as a `complementary` landmark unless the host sets its own `role`. With `collapse="sheet"` it stays in the page flow from 48rem and becomes an
 * off-canvas native popover below that width: the host gains `ui-sidebar--sheet`, `popover="auto"`,
 * `data-collapse="sheet"`, and `data-ui-sidebar`, and owns a core sidebar controller while it is
 * connected. A `lumen-sidebar-trigger` opens it by `id`, so a collapsible sidebar needs one. Without
 * `collapse`, or with `collapse="none"`, it renders the plain rail.
 */
export class LumenSidebarElement extends LumenElement {
  static override config: LumenElementConfig = lumenSidebarElementConfig
  #controller: LumenSidebarController | undefined
  #ownsSheetAttributes = false

  override connectedCallback() {
    super.connectedCallback()

    this.#sync()
  }

  override disconnectedCallback() {
    this.#controller?.destroy()

    this.#controller = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (name === 'collapse') this.#sync()
  }

  #sync() {
    if (this.getAttribute('collapse') !== 'sheet') {
      this.#controller?.destroy()

      this.#controller = undefined

      if (this.#ownsSheetAttributes) {
        for (const name of sheetAttributeNames) this.removeAttribute(name)
      }

      this.#ownsSheetAttributes = false

      return
    }

    const attributes = resolveLumenSidebarCollapse('sheet')

    for (const name of sheetAttributeNames) {
      const value = attributes[name]

      if (value !== undefined && this.getAttribute(name) !== value) this.setAttribute(name, value)
    }

    this.#ownsSheetAttributes = true

    // The controller reads the popover attribute when it starts, so it follows the attributes above.
    if (this.isConnected) this.#controller ??= createLumenSidebarController(this)
  }
}

export const lumenSidebarTriggerElementConfig = {
  baseClassName: '',
  observedAttributes: ['action', 'label', 'target'],
  tagName: 'lumen-sidebar-trigger'
} as const satisfies LumenElementConfig

interface SidebarTriggerParts {
  button: HTMLButtonElement
  /** Visually hidden name of the default icon; absent when authored content replaced the icon. */
  label: HTMLSpanElement | undefined
}

const hasContent = (nodes: readonly Node[]): boolean =>
  nodes.some(node => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()))

const span = (host: HTMLElement, className: string): HTMLSpanElement => {
  const element = host.ownerDocument.createElement('span')

  element.className = className

  return element
}

/** Reuses a button an earlier upgrade rendered, as in a cloned or server-rendered trigger. */
const adoptButton = (host: HTMLElement): SidebarTriggerParts | undefined => {
  const button = host.querySelector(':scope > button[data-slot="sidebar-trigger"]')

  if (!(button instanceof HTMLButtonElement)) return undefined

  const label = button.querySelector(':scope > .ui-button__content > .ui-sidebar-trigger__icon + .ui-sr-only')

  return { button, label: label instanceof HTMLSpanElement ? label : undefined }
}

/** Renders the ghost Button markup and moves authored children into its content wrapper. */
const createButton = (host: HTMLElement): SidebarTriggerParts => {
  const authored = Array.from(host.childNodes)
  const custom = hasContent(authored)
  const button = host.ownerDocument.createElement('button')
  const content = span(host, 'ui-button__content')
  const size = custom ? 'ui-button--default-size' : 'ui-button--icon'
  let label: HTMLSpanElement | undefined

  button.className = `ui-button ui-button--ghost ${size} ui-sidebar-trigger`

  button.dataset.slot = 'sidebar-trigger'

  button.type = 'button'

  if (custom) {
    content.append(...authored)
  } else {
    const icon = span(host, 'ui-sidebar-trigger__icon')

    icon.setAttribute('aria-hidden', 'true')

    label = span(host, 'ui-sr-only')

    content.append(icon, label)
  }

  button.append(content)

  host.replaceChildren(button)

  return { button, label }
}

/**
 * Opens or closes a `lumen-sidebar collapse="sheet"` through the native Popover API. The element
 * renders a ghost icon `<button>`, because `popovertarget` only works on a native button: `target`
 * names the sidebar `id`, `action` is `toggle` (default) or `close`, and `label` sets the visually
 * hidden name of the default icon. Children present when it connects replace the icon and the hidden
 * name. The button hides itself from 48rem and in browsers without popover support.
 */
export class LumenSidebarTriggerElement extends LumenElement {
  static override config: LumenElementConfig = lumenSidebarTriggerElementConfig
  #parts: SidebarTriggerParts | undefined
  #parseWait: AbortController | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (this.#parts) {
      this.#sync()

      return
    }

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      if (!this.isConnected) return

      this.#parts ??= adoptButton(this) ?? createButton(this)

      this.#sync()
    })
  }

  override disconnectedCallback() {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    this.#sync()
  }

  #sync() {
    const parts = this.#parts

    if (!parts) return

    const { button, label } = parts
    const action: LumenSidebarTriggerAction = this.getAttribute('action') === 'close' ? 'close' : 'toggle'
    const target = this.getAttribute('target')?.trim()

    button.dataset.action = action

    if (target) {
      button.setAttribute('popovertarget', target)

      button.setAttribute('aria-controls', target)
    } else {
      button.removeAttribute('popovertarget')

      button.removeAttribute('aria-controls')
    }

    button.setAttribute('popovertargetaction', resolveLumenSidebarTriggerAction(action))

    if (label) label.textContent = resolveLumenSidebarTriggerLabel(action, this.getAttribute('label'))
  }
}

export const defineLumenSidebar = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSidebarElementConfig, LumenSidebarElement, registry)
}

export const defineLumenSidebarTrigger = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSidebarTriggerElementConfig, LumenSidebarTriggerElement, registry)
}
