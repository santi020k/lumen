import { resolveLumenHeadingLevel, resolveLumenWorkspacePanelLayout } from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { readLumenTextAttribute, whenLumenChildrenParsed } from '../parse-ready.js'

type GeneratedPart = 'description' | 'header' | 'heading' | 'title'

export const lumenWorkspacePanelElementConfig = {
  baseClassName: 'ui-workspace-panel',
  defaults: { 'data-slot': 'workspace-panel' },
  observedAttributes: ['description', 'heading', 'heading-level', 'layout', 'padded'],
  tagName: 'lumen-workspace-panel'
} as const satisfies LumenElementConfig

let nextWorkspacePanelId = 0

/**
 * A titled panel that groups a heading, optional controls and the content they describe. Author
 * `workspace-panel-header` (holding `workspace-panel-heading`, with an h1-h6 `workspace-panel-title`
 * and a `workspace-panel-description`, and `workspace-panel-actions`) and `workspace-panel-body`
 * children, or set `heading`, `description` and `heading-level` to generate the header text.
 * Generated parts never replace authored ones. `layout="rail"` puts the header beside the body once
 * the panel is 56rem wide, and `padded` spaces the body. Exposes a region named by its title, like a
 * labelled `<section>`; author-supplied `role` and `aria-labelledby` win.
 */
export class LumenWorkspacePanelElement extends LumenElement {
  static override config: LumenElementConfig = lumenWorkspacePanelElementConfig
  readonly #generated = new Map<GeneratedPart, HTMLElement>()
  #observer: MutationObserver | undefined
  #ownsLabel = false
  #parsed = false
  #parseWait: AbortController | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    this.#syncState()

    if (this.#parsed) {
      this.#syncParts()

      this.#observe()

      return
    }

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      if (!this.isConnected) return

      this.#parsed = true

      this.#syncParts()

      this.#observe()
    })
  }

  override disconnectedCallback(): void {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#observer?.disconnect()

    this.#observer = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    this.#syncState()

    if (this.#parsed && this.isConnected && previousValue !== value) this.#syncParts()
  }

  /** Unknown layouts stack, matching the Astro and React adapters. */
  #syncState(): void {
    this.dataset.layout = resolveLumenWorkspacePanelLayout(this.getAttribute('layout'))

    this.toggleAttribute('data-padded', this.hasAttribute('padded'))
  }

  #observe(): void {
    this.#observer?.disconnect()

    if (typeof MutationObserver === 'undefined') return

    this.#observer = new MutationObserver(() => {
      this.#syncLabel()
    })

    this.#observer.observe(this, { childList: true, subtree: true })
  }

  #syncParts(): void {
    this.#syncTextPart('title', 'heading')

    this.#syncTextPart('description', 'description')

    for (const part of ['heading', 'header'] as const) {
      if (this.#generated.get(part)?.childElementCount === 0) this.#removeGenerated(part)
    }

    this.#syncLabel()
  }

  /** The first element with the part's `data-slot` that this element did not generate. */
  #authoredPart(slot: string, generated: HTMLElement | undefined): HTMLElement | undefined {
    for (const element of this.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)) {
      if (element !== generated) return element
    }

    return undefined
  }

  #removeGenerated(part: GeneratedPart): void {
    this.#generated.get(part)?.remove()

    this.#generated.delete(part)
  }

  #createPart(part: GeneratedPart, tag: string): HTMLElement {
    const element = this.ownerDocument.createElement(tag)

    element.className = `ui-workspace-panel__${part}`

    element.dataset.slot = `workspace-panel-${part}`

    return element
  }

  #header(): HTMLElement {
    const existing =
      this.#generated.get('header') ?? this.querySelector<HTMLElement>(':scope > [data-slot="workspace-panel-header"]')

    if (existing) return existing

    const header = this.#createPart('header', 'div')

    this.prepend(header)

    this.#generated.set('header', header)

    return header
  }

  #heading(): HTMLElement {
    const header = this.#header()
    const existing =
      this.#generated.get('heading') ?? header.querySelector<HTMLElement>('[data-slot="workspace-panel-heading"]')

    if (existing) return existing

    const heading = this.#createPart('heading', 'div')

    header.prepend(heading)

    this.#generated.set('heading', heading)

    return heading
  }

  #titleTag(): string {
    return `h${resolveLumenHeadingLevel(this.getAttribute('heading-level'), 2)}`
  }

  #syncTextPart(part: 'description' | 'title', attribute: string): void {
    const generated = this.#generated.get(part)
    const text = readLumenTextAttribute(this, attribute)

    if (this.#authoredPart(`workspace-panel-${part}`, generated) || text === undefined) {
      this.#removeGenerated(part)

      return
    }

    const tag = part === 'title' ? this.#titleTag() : 'p'
    let element = generated

    if (element && element.tagName !== tag.toUpperCase()) {
      const replacement = this.#createPart(part, tag)

      replacement.id = element.id

      element.replaceWith(replacement)

      element = replacement
    }

    if (!element) {
      element = this.#createPart(part, tag)

      const heading = this.#heading()
      const title = heading.querySelector('[data-slot="workspace-panel-title"]')

      if (part === 'title') heading.prepend(element)
      else if (title) title.after(element)
      else heading.append(element)
    }

    element.textContent = text

    this.#generated.set(part, element)
  }

  #syncLabel(): void {
    const title = this.querySelector<HTMLElement>('[data-slot="workspace-panel-title"]')

    if (this.hasAttribute('aria-labelledby') && !this.#ownsLabel) return

    if (!title) {
      if (this.#ownsLabel) {
        this.removeAttribute('aria-labelledby')

        if (this.getAttribute('role') === 'region') this.removeAttribute('role')

        this.#ownsLabel = false
      }

      return
    }

    if (!title.id) {
      nextWorkspacePanelId += 1

      title.id = `${this.id || `lumen-workspace-panel-${nextWorkspacePanelId}`}-title`
    }

    if (this.getAttribute('aria-labelledby') !== title.id) this.setAttribute('aria-labelledby', title.id)

    if (!this.hasAttribute('role')) this.setAttribute('role', 'region')

    this.#ownsLabel = true
  }
}

export const defineLumenWorkspacePanel = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenWorkspacePanelElementConfig, LumenWorkspacePanelElement, registry)
}
