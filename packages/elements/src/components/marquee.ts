import {
  bindLumenMarqueeVelocity,
  type LumenMarqueeVelocity,
  normalizeLumenMarqueeDirection,
  normalizeLumenMarqueeGap,
  normalizeLumenMarqueeVelocity,
  resolveLumenMarqueeDuration
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export type { LumenMarqueeDirection } from '@santi020k/lumen-core'
export type LumenMarqueeSpeed = 'slow' | 'normal' | 'fast'
export type LumenMarqueeOutline = 'none' | 'alternate'

export const lumenMarqueeElementConfig = {
  baseClassName: 'ui-marquee',
  observedAttributes: [
    'decorative',
    'direction',
    'duration',
    'fade',
    'gap',
    'items',
    'label',
    'outline',
    'pause-control',
    'pause-label',
    'pause-on-hover',
    'separator',
    'speed',
    'velocity'
  ],
  tagName: 'lumen-marquee'
} as const satisfies LumenElementConfig

const readItems = (value: unknown): string[] => {
  if (!Array.isArray(value)) return []

  const items: string[] = []

  for (const item of value) {
    if (typeof item !== 'string') continue

    const trimmed = item.trim()

    if (trimmed) items.push(trimmed)
  }

  return items
}

const parseItemsAttribute = (value: string | null): string[] => {
  if (value === null) return []

  try {
    const parsed: unknown = JSON.parse(value)

    return readItems(parsed)
  } catch {
    return []
  }
}

const booleanAttribute = (root: HTMLElement, name: string, fallback: boolean): boolean => {
  if (!root.hasAttribute(name)) return fallback

  return root.getAttribute(name) !== 'false'
}

const resolveSpeed = (value: string | null): LumenMarqueeSpeed =>
  value === 'slow' || value === 'fast' ? value : 'normal'

/** Keeps authored `<li>` children and wraps any other element or non-blank text in one. */
const toListItem = (document: Document, node: ChildNode): HTMLLIElement | undefined => {
  if (node instanceof HTMLLIElement) return node

  const isElement = node instanceof Element
  const isText = node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== ''

  if (!isElement && !isText) return undefined

  const entry = document.createElement('li')

  entry.append(node)

  return entry
}

/** Deep-copies a list item for the loop clone without any `id`, so the clone never repeats IDs. */
const cloneWithoutIds = (item: HTMLLIElement): Node => {
  const clone = item.cloneNode(true)

  if (clone instanceof Element) {
    clone.removeAttribute('id')

    for (const element of clone.querySelectorAll('[id]')) element.removeAttribute('id')
  }

  return clone
}

/**
 * Scrolling band. Provide items through the `items` property or a JSON string array in the `items`
 * attribute; item text is always assigned with textContent, never parsed as HTML. Without items,
 * the first non-empty set of direct children becomes a visible list plus an `aria-hidden`, `inert`
 * clone without `id` attributes. Children added after connection, as the parser does when the
 * element is defined first, are picked up by a child-list observer until that first read.
 */
export class LumenMarqueeElement extends LumenElement {
  static override config = lumenMarqueeElementConfig

  private itemData: readonly string[] | undefined

  private authoredItems: readonly HTMLLIElement[] | undefined

  private childObserver: MutationObserver | undefined

  private velocityCleanup: (() => void) | undefined

  private velocityMode: LumenMarqueeVelocity = 'none'

  /** Top-level nodes this element rendered, so they are never read back as authored children. */
  private readonly ownedNodes = new WeakSet<Node>()

  get items(): readonly string[] {
    return this.itemData ?? parseItemsAttribute(this.getAttribute('items'))
  }

  set items(value: readonly string[]) {
    this.itemData = readItems(value)

    if (this.isConnected) this.render()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.render()
  }

  override disconnectedCallback(): void {
    this.stopObservingChildren()

    this.velocityCleanup?.()

    this.velocityCleanup = undefined

    this.velocityMode = 'none'

    super.disconnectedCallback()
  }

  /** Watches for late authored children until the first non-empty read caches them. */
  private observeChildren(): void {
    if (this.authoredItems || !this.isConnected) return

    this.childObserver ??= new MutationObserver(records => {
      const isAuthored = (node: Node): boolean => !this.ownedNodes.has(node)
      const authoredAdded = records.some(record => Array.from(record.addedNodes).some(isAuthored))

      if (authoredAdded && this.isConnected) this.render()
    })

    this.childObserver.observe(this, { childList: true })
  }

  private stopObservingChildren(): void {
    this.childObserver?.disconnect()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (name === 'items') this.itemData = undefined

    if (this.isConnected) this.render()
  }

  /** Reads authored children, caching only a non-empty read so late children are still found. */
  private readAuthoredItems(): readonly HTMLLIElement[] {
    if (this.authoredItems) return this.authoredItems

    const authored: HTMLLIElement[] = []

    for (const node of Array.from(this.childNodes)) {
      const item = this.ownedNodes.has(node) ? undefined : toListItem(this.ownerDocument, node)

      if (item) authored.push(item)
    }

    if (authored.length > 0) this.authoredItems = authored

    return authored
  }

  private render(): void {
    // Our own child mutations must not trigger another render; observe again once they are done.
    this.stopObservingChildren()

    this.renderContent()

    this.syncVelocity()

    this.observeChildren()
  }

  /** Rebinds only when the mode changes; the binding finds the current track on every frame. */
  private syncVelocity(): void {
    const mode = this.hidden ? 'none' : normalizeLumenMarqueeVelocity(this.getAttribute('velocity'))

    if (mode === this.velocityMode) return

    this.velocityCleanup?.()

    this.velocityMode = mode

    this.velocityCleanup = mode === 'none' ? undefined : bindLumenMarqueeVelocity(this, mode)
  }

  private renderContent(): void {
    const authoredItems = this.readAuthoredItems()
    const items = this.items
    const usesList = items.length === 0 && authoredItems.length > 0
    const decorative = booleanAttribute(this, 'decorative', !usesList)
    const outline: LumenMarqueeOutline = this.getAttribute('outline') === 'alternate' ? 'alternate' : 'none'

    this.applyState(outline)

    this.hidden = items.length === 0 && !usesList

    if (this.hidden) {
      // Nothing authored was found, so only rendered parts and blank text are removed here.
      this.replaceChildren()

      return
    }

    this.applyAccessibility(decorative)

    const track = usesList ? this.createListTrack(authoredItems, decorative) : this.createItemTrack(items, outline)
    const children: HTMLElement[] = decorative || usesList ? [track] : [this.createList(items), track]

    if (booleanAttribute(this, 'pause-control', true)) children.push(this.createControl())

    this.replaceKeepingToggleFocus(children)
  }

  /** Rebuilding drops focus, so return it to the new pause toggle when the old one held it. */
  private replaceKeepingToggleFocus(children: readonly HTMLElement[]): void {
    const previousToggle = this.currentToggle()
    const toggleFocused = previousToggle !== null && this.ownerDocument.activeElement === previousToggle

    for (const child of children) this.ownedNodes.add(child)

    this.replaceChildren(...children)

    if (toggleFocused) this.currentToggle()?.focus()
  }

  private createItemTrack(items: readonly string[], outline: LumenMarqueeOutline): HTMLDivElement {
    const track = this.ownerDocument.createElement('div')

    track.className = 'ui-marquee__track'

    track.setAttribute('aria-hidden', 'true')

    const separator = this.getAttribute('separator') ?? '•'

    track.append(this.createSet(items, outline, separator, false), this.createSet(items, outline, separator, true))

    return track
  }

  private createListTrack(authoredItems: readonly HTMLLIElement[], decorative: boolean): HTMLDivElement {
    const document = this.ownerDocument
    const track = document.createElement('div')
    const list = document.createElement('ul')
    const clone = document.createElement('ul')

    track.className = 'ui-marquee__track'

    if (decorative) {
      track.setAttribute('aria-hidden', 'true')

      track.toggleAttribute('inert', true)
    }

    for (const set of [list, clone]) {
      set.className = 'ui-marquee__set ui-marquee__list'

      set.setAttribute('role', 'list')
    }

    clone.setAttribute('aria-hidden', 'true')

    clone.setAttribute('data-copy', '')

    clone.toggleAttribute('inert', true)

    list.append(...authoredItems)

    clone.append(...authoredItems.map(cloneWithoutIds))

    track.append(list, clone)

    return track
  }

  private currentToggle(): HTMLInputElement | null {
    return this.querySelector<HTMLInputElement>(':scope > .ui-marquee__control .ui-marquee__toggle')
  }

  private createControl(): HTMLLabelElement {
    const document = this.ownerDocument
    const paused = this.currentToggle()?.checked ?? false
    const control = document.createElement('label')
    const toggle = document.createElement('input')
    const text = document.createElement('span')

    control.className = 'ui-marquee__control'

    toggle.className = 'ui-marquee__toggle'

    toggle.type = 'checkbox'

    toggle.checked = paused

    text.textContent = this.getAttribute('pause-label')?.trim() || 'Pause animation'

    control.append(toggle, text)

    return control
  }

  private applyState(outline: LumenMarqueeOutline): void {
    this.dataset.speed = resolveSpeed(this.getAttribute('speed'))

    this.dataset.direction = normalizeLumenMarqueeDirection(this.getAttribute('direction'))

    const gap = normalizeLumenMarqueeGap(this.getAttribute('gap'))

    if (gap) this.dataset.gap = gap
    else delete this.dataset.gap

    this.toggleAttribute('data-fade', booleanAttribute(this, 'fade', false))

    const duration = resolveLumenMarqueeDuration(this.getAttribute('duration'))

    if (duration) this.style.setProperty('--ui-marquee-duration', duration)
    else this.style.removeProperty('--ui-marquee-duration')

    this.dataset.outline = outline

    this.toggleAttribute('data-pause-on-hover', booleanAttribute(this, 'pause-on-hover', true))

    const velocity = normalizeLumenMarqueeVelocity(this.getAttribute('velocity'))

    if (velocity === 'none') delete this.dataset.velocity
    else this.dataset.velocity = velocity
  }

  private applyAccessibility(decorative: boolean): void {
    const label = this.getAttribute('label')?.trim()

    if (decorative) {
      this.removeAttribute('role')

      this.removeAttribute('aria-label')

      return
    }

    this.setAttribute('role', 'group')

    if (label) this.setAttribute('aria-label', label)
    else this.removeAttribute('aria-label')
  }

  private createList(items: readonly string[]): HTMLUListElement {
    const list = this.ownerDocument.createElement('ul')

    list.className = 'ui-sr-only'

    for (const item of items) {
      const entry = this.ownerDocument.createElement('li')

      entry.textContent = item

      list.append(entry)
    }

    return list
  }

  private createSet(
    items: readonly string[],
    outline: LumenMarqueeOutline,
    separator: string,
    duplicate: boolean
  ): HTMLDivElement {
    const document = this.ownerDocument
    const set = document.createElement('div')

    set.className = 'ui-marquee__set'

    if (duplicate) {
      set.setAttribute('aria-hidden', 'true')

      set.setAttribute('data-copy', '')

      set.toggleAttribute('inert', true)
    }

    items.forEach((item, index) => {
      const word = document.createElement('span')

      word.className = 'ui-marquee__item'

      word.toggleAttribute('data-outline', outline === 'alternate' && index % 2 === 1)

      word.append(document.createTextNode(item))

      if (separator) {
        const mark = document.createElement('span')

        mark.className = 'ui-marquee__separator'

        mark.setAttribute('aria-hidden', 'true')

        mark.textContent = separator

        word.append(mark)
      }

      set.append(word)
    })

    return set
  }
}

export const defineLumenMarquee = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenMarqueeElementConfig, LumenMarqueeElement, registry)
}
