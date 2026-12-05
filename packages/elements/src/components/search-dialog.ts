import {
  createLumenSearchDialogController,
  type LumenSearchDialogController,
  type LumenSearchDialogLabels,
  type LumenSearchProvider,
  lumenSearchDialogStatusLabelAttributes,
  lumenSearchDialogTriggerClassName,
  lumenSearchDialogTriggerLabel,
  resolveLumenSearchDialogIds,
  resolveLumenSearchDialogLabels,
  syncLumenSearchDialogTrigger
} from '@santi020k/lumen-core'

import { LumenDialogBehaviorElement } from '../editorial-behaviors.js'
import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { whenLumenChildrenParsed } from '../parse-ready.js'

/** Host attributes that override the default copy, keyed by label. */
export const lumenSearchDialogLabelAttributes = {
  close: 'close-label',
  empty: 'empty-label',
  failure: 'failure-label',
  field: 'field-label',
  loading: 'loading-label',
  results: 'results-label',
  retry: 'retry-label',
  title: 'title-label'
} as const satisfies Record<keyof LumenSearchDialogLabels, string>

export const lumenSearchDialogElementConfig = {
  baseClassName: 'ui-dialog ui-search-dialog',
  observedAttributes: ['id', 'shortcut', ...Object.values(lumenSearchDialogLabelAttributes)],
  tagName: 'lumen-search-dialog'
} as const satisfies LumenElementConfig

const isProvider = (value: unknown): value is LumenSearchProvider => typeof value === 'function'

const create = <K extends keyof HTMLElementTagNameMap>(
  host: HTMLElement,
  tagName: K,
  className: string,
  slot?: string
): HTMLElementTagNameMap[K] => {
  const element = host.ownerDocument.createElement(tagName)

  if (className) element.className = className

  if (slot) element.setAttribute('data-slot', slot)

  return element
}

const createButton = (host: HTMLElement, className: string, slot: string): HTMLButtonElement => {
  const button = create(host, 'button', `ui-button ui-button--outline ui-button--default-size ${className}`, slot)

  button.type = 'button'

  button.append(create(host, 'span', 'ui-button__content'))

  return button
}

/** Renders the dialog markup Astro and React render, so the shared CSS and controller apply as is. */
const createDialog = (host: HTMLElement): HTMLDialogElement => {
  const dialog = create(host, 'dialog', '', 'search-dialog')
  const header = create(host, 'header', 'ui-dialog-header', 'dialog-header')
  const title = create(host, 'h2', 'ui-dialog-title', 'dialog-title')
  const close = createButton(host, 'ui-dialog-close', 'dialog-close')
  const body = create(host, 'div', 'ui-dialog-body ui-search-dialog__body', 'dialog-body')
  const label = create(host, 'label', 'ui-label')
  const field = create(host, 'input', 'ui-input ui-search-field', 'search-dialog-field')
  const status = create(host, 'p', 'ui-search-dialog__status', 'search-dialog-status')
  const retry = createButton(host, 'ui-search-dialog__retry', 'search-dialog-retry')
  const results = create(host, 'ol', 'ui-search-dialog__results', 'search-dialog-results')

  dialog.setAttribute('data-ui-search-dialog', '')
  close.setAttribute('data-ui-dialog-close', '')
  field.type = 'search'
  field.autocomplete = 'off'
  field.autofocus = true
  status.setAttribute('role', 'status')
  retry.hidden = true

  header.append(title, close)
  body.append(label, field, status, retry, results)
  dialog.append(header, body)

  return dialog
}

const owned = (dialog: HTMLDialogElement, slot: string): HTMLElement | undefined => {
  const element = dialog.querySelector(`[data-slot="${slot}"]`)

  return element instanceof HTMLElement ? element : undefined
}

const setText = (element: HTMLElement | undefined, text: string): void => {
  const target = element?.querySelector(':scope > .ui-button__content') ?? element

  if (target && target.textContent !== text) target.textContent = text
}

/**
 * Modal site search. It renders its own native `<dialog>`, title, search field, live status, retry
 * button and results list, and owns the shared core controller while connected. Set the `search`
 * property to a provider, or answer `ui:search-dialog-request` with `bindLumenSearchDialog`.
 * `*-label` attributes override the copy and `shortcut="false"` turns off Ctrl+K and Command+K.
 */
export class LumenSearchDialogElement extends LumenDialogBehaviorElement {
  static override config: LumenElementConfig = lumenSearchDialogElementConfig
  #controller: LumenSearchDialogController | undefined
  #dialog: HTMLDialogElement | undefined
  #search: LumenSearchProvider | undefined

  /** Returns the results for a query; a newer query aborts the signal. */
  get search(): LumenSearchProvider | undefined {
    return this.#search
  }

  set search(value: LumenSearchProvider | undefined) {
    this.#search = isProvider(value) ? value : undefined

    this.#controller?.refresh()
  }

  override connectedCallback() {
    this.#upgradeSearchProperty()

    if (!this.#dialog) {
      const existing = this.querySelector(':scope > dialog[data-ui-search-dialog]')

      this.#dialog = existing instanceof HTMLDialogElement ? existing : createDialog(this)

      if (!existing) this.prepend(this.#dialog)
    }

    this.#sync()

    super.connectedCallback()

    this.#controller ??= this.#createController(this.#dialog)
  }

  override disconnectedCallback() {
    this.#controller?.destroy()

    this.#controller = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    this.#sync()

    // Triggers point at the host id, so a new id needs a controller that syncs them again.
    if (name === 'id' && previousValue !== value && this.#controller && this.#dialog) {
      this.#controller.destroy()

      this.#controller = this.#createController(this.#dialog)
    }
  }

  #createController(dialog: HTMLDialogElement): LumenSearchDialogController {
    return createLumenSearchDialogController(dialog, {
      hide: () => {
        this.close()
      },
      host: this,
      search: () => this.#search,
      show: target => {
        this.show(target)
      }
    })
  }

  /** A `search` property set before the element upgraded shadows the accessor; move it behind the setter. */
  #upgradeSearchProperty(): void {
    if (!Object.hasOwn(this, 'search')) return

    const value: unknown = Reflect.get(this, 'search')

    Reflect.deleteProperty(this, 'search')

    this.search = isProvider(value) ? value : undefined
  }

  #sync(): void {
    const dialog = this.#dialog

    if (!dialog) return

    const labels = resolveLumenSearchDialogLabels({
      close: this.getAttribute(lumenSearchDialogLabelAttributes.close),
      empty: this.getAttribute(lumenSearchDialogLabelAttributes.empty),
      failure: this.getAttribute(lumenSearchDialogLabelAttributes.failure),
      field: this.getAttribute(lumenSearchDialogLabelAttributes.field),
      loading: this.getAttribute(lumenSearchDialogLabelAttributes.loading),
      results: this.getAttribute(lumenSearchDialogLabelAttributes.results),
      retry: this.getAttribute(lumenSearchDialogLabelAttributes.retry),
      title: this.getAttribute(lumenSearchDialogLabelAttributes.title)
    })
    const id = this.id || 'search-dialog'
    const ids = resolveLumenSearchDialogIds(id)
    const title = owned(dialog, 'dialog-title')
    const field = owned(dialog, 'search-dialog-field')
    const label = dialog.querySelector('label')

    dialog.id = `${id}-dialog`
    dialog.setAttribute('aria-labelledby', ids.title)
    dialog.toggleAttribute('data-shortcut', this.getAttribute('shortcut') !== 'false')

    for (const key of ['empty', 'failure', 'loading', 'results'] as const) {
      dialog.setAttribute(lumenSearchDialogStatusLabelAttributes[key], labels[key])
    }

    if (title) title.id = ids.title

    if (field) field.id = ids.field

    label?.setAttribute('for', ids.field)

    setText(title, labels.title)
    setText(owned(dialog, 'dialog-close'), labels.close)
    setText(owned(dialog, 'search-dialog-retry'), labels.retry)

    if (label) setText(label, labels.field)
  }
}

export const lumenSearchDialogTriggerElementConfig = {
  baseClassName: '',
  observedAttributes: ['href', 'label', 'target'],
  tagName: 'lumen-search-dialog-trigger'
} as const satisfies LumenElementConfig

interface TriggerParts {
  link: HTMLAnchorElement
  /** Generated text, absent when authored content names the trigger. */
  text: HTMLSpanElement | undefined
}

const hasContent = (nodes: readonly Node[]): boolean =>
  nodes.some(node => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()))

/** Prepares an authored `<a href>` child, so the trigger stays a working link before upgrade. */
const prepareLink = (host: HTMLElement): TriggerParts => {
  const authored = host.querySelector(':scope > a[href]')
  const link = authored instanceof HTMLAnchorElement ? authored : create(host, 'a', '')
  const existing = link.querySelector(':scope > .ui-button__content')

  if (existing) {
    const text = existing.querySelector(':scope > [data-slot="search-dialog-label"]')

    return { link, text: text instanceof HTMLSpanElement ? text : undefined }
  }

  const contentNodes = Array.from(authored ? link.childNodes : host.childNodes)
  const content = create(host, 'span', 'ui-button__content')
  const name = create(host, 'span', '')
  const hint = create(host, 'kbd', 'ui-kbd ui-search-dialog-trigger__shortcut', 'search-dialog-shortcut')
  const custom = hasContent(contentNodes)

  if (custom) name.append(...contentNodes)
  else name.setAttribute('data-slot', 'search-dialog-label')

  hint.setAttribute('aria-hidden', 'true')
  hint.textContent = 'Ctrl K'
  content.append(name, hint)
  link.replaceChildren(content)

  if (!authored) host.replaceChildren(link)

  return { link, text: custom ? undefined : name }
}

/**
 * Opens a `lumen-search-dialog` by `target` id. Author an `<a href>` child, or set `href`, so the
 * trigger links to a search page without JavaScript; once the dialog is ready it opens the dialog
 * instead and shows the Ctrl K or Command K hint. `label` sets the text when there is no content.
 */
export class LumenSearchDialogTriggerElement extends LumenElement {
  static override config: LumenElementConfig = lumenSearchDialogTriggerElementConfig
  #parts: TriggerParts | undefined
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

      this.#parts ??= prepareLink(this)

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

  #sync(): void {
    const parts = this.#parts

    if (!parts) return

    const { link, text } = parts
    const target = this.getAttribute('target')?.trim()
    const href = this.getAttribute('href')

    link.classList.add(...lumenSearchDialogTriggerClassName.split(' '))
    link.setAttribute('data-slot', 'search-dialog-trigger')

    if (target) link.setAttribute('data-ui-search-dialog-trigger', target)
    else link.removeAttribute('data-ui-search-dialog-trigger')

    // A link without href is not focusable, so a created link always gets one.
    if (href !== null) link.setAttribute('href', href)
    else if (!link.hasAttribute('href')) link.setAttribute('href', '#')

    if (text) text.textContent = this.getAttribute('label')?.trim() || lumenSearchDialogTriggerLabel

    syncLumenSearchDialogTrigger(link)
  }
}

export const defineLumenSearchDialog = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSearchDialogElementConfig, LumenSearchDialogElement, registry)
}

export const defineLumenSearchDialogTrigger = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSearchDialogTriggerElementConfig, LumenSearchDialogTriggerElement, registry)
}
