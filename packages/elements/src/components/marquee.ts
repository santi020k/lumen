import { defineLumenElement, type LumenCustomElementRegistry, LumenElement, type LumenElementConfig } from '../element-base.js'

export type LumenMarqueeSpeed = 'slow' | 'normal' | 'fast'
export type LumenMarqueeDirection = 'start' | 'end'
export type LumenMarqueeOutline = 'none' | 'alternate'

export const lumenMarqueeElementConfig = {
  baseClassName: 'ui-marquee',
  observedAttributes: [
    'decorative', 'direction', 'items', 'label', 'outline', 'pause-control', 'pause-label', 'pause-on-hover', 'separator', 'speed'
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

const resolveSpeed = (value: string | null): LumenMarqueeSpeed => value === 'slow' || value === 'fast' ? value : 'normal'

/**
 * Decorative scrolling band. Provide items through the `items` property or a JSON string array in
 * the `items` attribute. Item text is always assigned with textContent, never parsed as HTML.
 */
export class LumenMarqueeElement extends LumenElement {
  static override config = lumenMarqueeElementConfig

  private itemData: readonly string[] | undefined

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

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (name === 'items') this.itemData = undefined

    if (this.isConnected) this.render()
  }

  private render(): void {
    const items = this.items
    const decorative = booleanAttribute(this, 'decorative', true)
    const outline: LumenMarqueeOutline = this.getAttribute('outline') === 'alternate' ? 'alternate' : 'none'

    this.applyState(outline)

    this.hidden = items.length === 0

    if (items.length === 0) {
      this.replaceChildren()

      return
    }

    this.applyAccessibility(decorative)

    const track = this.ownerDocument.createElement('div')

    track.className = 'ui-marquee__track'

    track.setAttribute('aria-hidden', 'true')

    const separator = this.getAttribute('separator') ?? '•'

    track.append(this.createSet(items, outline, separator, false), this.createSet(items, outline, separator, true))

    const children: HTMLElement[] = decorative ? [track] : [this.createList(items), track]

    if (booleanAttribute(this, 'pause-control', true)) children.push(this.createControl())

    this.replaceKeepingToggleFocus(children)
  }

  /** Rebuilding drops focus, so return it to the new pause toggle when the old one held it. */
  private replaceKeepingToggleFocus(children: readonly HTMLElement[]): void {
    const previousToggle = this.currentToggle()
    const toggleFocused = previousToggle !== null && this.ownerDocument.activeElement === previousToggle

    this.replaceChildren(...children)

    if (toggleFocused) this.currentToggle()?.focus()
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

    this.dataset.direction = this.getAttribute('direction') === 'end' ? 'end' : 'start'

    this.dataset.outline = outline

    this.toggleAttribute('data-pause-on-hover', booleanAttribute(this, 'pause-on-hover', true))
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
    items: readonly string[], outline: LumenMarqueeOutline, separator: string, duplicate: boolean
  ): HTMLDivElement {
    const document = this.ownerDocument
    const set = document.createElement('div')

    set.className = 'ui-marquee__set'

    if (duplicate) {
      set.setAttribute('aria-hidden', 'true')

      set.setAttribute('data-copy', '')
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
