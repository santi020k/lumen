import {
  type LumenHeadingLevel,
  resolveLumenHeadingLevel,
  resolveLumenHeroLayout,
  resolveLumenSectionHelp
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { readLumenTextAttribute, whenLumenChildrenParsed } from '../parse-ready.js'

type HeaderPrefix = 'hero' | 'page-header' | 'section-header'

type TextPart = 'description' | 'eyebrow' | 'title'

const headerTextAttributes = ['description', 'eyebrow', 'heading', 'heading-level'] as const

/** Attribute that fills each generated text part. */
const textPartAttributes: Readonly<Record<TextPart, string>> = {
  description: 'description',
  eyebrow: 'eyebrow',
  title: 'heading'
}

/**
 * Shared layout behavior for the header family. Authored children with `data-slot="<prefix>-*"`
 * always win. The `heading`, `eyebrow`, and `description` attributes generate the matching part
 * as text (never HTML) when the author did not supply it, inside a `<prefix>-content` wrapper;
 * `heading-level` picks the generated heading element. Generated parts update with their
 * attributes and are removed when the attribute is removed; authored parts are never changed.
 */
abstract class LumenHeaderLayoutElement extends LumenElement {
  protected abstract readonly partPrefix: HeaderPrefix
  protected abstract readonly defaultHeadingLevel: LumenHeadingLevel
  protected parsed = false
  private readonly generated = new Map<TextPart | 'content' | 'count' | 'help', HTMLElement>()
  private parseWait: AbortController | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    if (this.parsed) {
      this.syncParts()

      this.afterParse()

      return
    }

    this.parseWait?.abort()

    this.parseWait = whenLumenChildrenParsed(this, () => {
      this.parseWait = undefined

      if (!this.isConnected) return

      this.parsed = true

      this.syncParts()

      this.afterParse()
    })
  }

  override disconnectedCallback(): void {
    this.parseWait?.abort()

    this.parseWait = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.parsed && this.isConnected && previousValue !== value) {
      this.syncParts()

      this.afterAttributeChange()
    }
  }

  /** Runs once the children are available, after the generated parts are in place. */
  protected afterParse(): void {
    /* Subclasses add labelling or observers. */
  }

  protected afterAttributeChange(): void {
    /* Subclasses react to attribute changes after the parts update. */
  }

  /** Extra generated parts, such as the section header count. */
  protected syncExtraParts(): void {
    /* Subclasses add parts. */
  }

  protected generatedPart(name: TextPart | 'content' | 'count' | 'help'): HTMLElement | undefined {
    return this.generated.get(name)
  }

  protected setGeneratedPart(name: TextPart | 'content' | 'count' | 'help', element: HTMLElement | undefined): void {
    if (element) this.generated.set(name, element)
    else this.generated.delete(name)
  }

  /** The first element with the part's `data-slot` that this element did not generate. */
  protected authoredPart(slot: string, generated: HTMLElement | undefined): HTMLElement | undefined {
    for (const element of this.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)) {
      if (element !== generated) return element
    }

    return undefined
  }

  protected removeGenerated(name: TextPart | 'content' | 'count' | 'help'): void {
    this.generated.get(name)?.remove()

    this.generated.delete(name)
  }

  private syncParts(): void {
    for (const part of ['eyebrow', 'title', 'description'] as const) this.syncTextPart(part)

    this.syncExtraParts()

    const content = this.generated.get('content')

    if (content?.childElementCount === 0) this.removeGenerated('content')
  }

  protected content(): HTMLElement {
    const slot = `${this.partPrefix}-content`
    const existing = this.generated.get('content') ?? this.querySelector<HTMLElement>(`:scope > [data-slot="${slot}"]`)

    if (existing) return existing

    const content = this.ownerDocument.createElement('div')

    content.className = `ui-${this.partPrefix}__content`

    content.dataset.slot = slot

    const leading = this.querySelector(`:scope > [data-slot="${this.partPrefix}-leading"]`)

    if (leading) leading.after(content)
    else this.prepend(content)

    this.generated.set('content', content)

    return content
  }

  private createTextPart(part: TextPart): HTMLElement {
    const tag = part === 'title' ? `h${this.headingLevel()}` : 'p'
    const element = this.ownerDocument.createElement(tag)

    element.className =
      part === 'eyebrow' ? `ui-eyebrow ui-${this.partPrefix}__eyebrow` : `ui-${this.partPrefix}__${part}`

    element.dataset.slot = `${this.partPrefix}-${part}`

    return element
  }

  private headingLevel(): LumenHeadingLevel {
    return resolveLumenHeadingLevel(this.getAttribute('heading-level'), this.defaultHeadingLevel)
  }

  /** Places a new part after the parts that come before it in the content wrapper. */
  private insertTextPart(content: HTMLElement, part: TextPart, element: HTMLElement): void {
    const order: readonly TextPart[] = ['eyebrow', 'title', 'description']
    const previous = order.slice(0, order.indexOf(part)).reverse()

    for (const candidate of previous) {
      const anchor = content.querySelector(`:scope > [data-slot="${this.partPrefix}-${candidate}"]`)

      if (anchor) {
        anchor.after(element)

        return
      }
    }

    content.prepend(element)
  }

  private syncTextPart(part: TextPart): void {
    const generated = this.generated.get(part)
    const text = readLumenTextAttribute(this, textPartAttributes[part])

    if (this.authoredPart(`${this.partPrefix}-${part}`, generated) || text === undefined) {
      this.removeGenerated(part)

      return
    }

    const content = this.content()
    let element = generated

    if (element && part === 'title' && element.tagName !== `H${this.headingLevel()}`) {
      const replacement = this.createTextPart(part)

      replacement.id = element.id

      replacement.append(...Array.from(element.childNodes))

      element.replaceWith(replacement)

      element = replacement
    }

    if (!element) {
      element = this.createTextPart(part)

      this.insertTextPart(content, part, element)
    }

    this.generated.set(part, element)

    const count = this.generated.get('count')
    const keepCount = count?.parentElement === element ? count : undefined

    element.textContent = text

    if (keepCount) element.append(keepCount)
  }
}

export const lumenPageHeaderElementConfig = {
  baseClassName: 'ui-page-header',
  defaults: { 'data-slot': 'page-header' },
  observedAttributes: headerTextAttributes,
  tagName: 'lumen-page-header'
} as const satisfies LumenElementConfig

/**
 * Page header layout. Author the parts as children with `data-slot`:
 * `page-header-leading`, `page-header-content` (holding `page-header-eyebrow`,
 * an h1-h6 `page-header-title`, and `page-header-description`),
 * `page-header-actions`, and `page-header-body`, or set the `heading`, `eyebrow`,
 * `description`, and `heading-level` attributes to generate the text parts.
 * The element has no implicit landmark role; place it inside a `<header>` when it
 * heads the page.
 */
export class LumenPageHeaderElement extends LumenHeaderLayoutElement {
  static override config: LumenElementConfig = lumenPageHeaderElementConfig
  protected readonly defaultHeadingLevel = 1
  protected readonly partPrefix = 'page-header'
}

let sectionHelpSequence = 0

export const lumenSectionHeaderElementConfig = {
  attributeClasses: { size: { sm: 'ui-section-header--sm' } },
  baseClassName: 'ui-section-header',
  defaults: { 'data-slot': 'section-header' },
  observedAttributes: [...headerTextAttributes, 'count', 'help', 'help-label', 'help-mode', 'size'],
  tagName: 'lumen-section-header'
} as const satisfies LumenElementConfig

/**
 * Section header layout with the same `section-header-*` parts and attributes as the
 * page header, an h2 by default, plus an optional `section-header-count` inside the
 * title. The `count` attribute generates the count when the author did not supply one;
 * assistive technology reads it as "Title (count)".
 */
export class LumenSectionHeaderElement extends LumenHeaderLayoutElement {
  static override config: LumenElementConfig = lumenSectionHeaderElementConfig
  protected readonly defaultHeadingLevel = 2
  protected readonly partPrefix = 'section-header'

  private syncHelp(): void {
    const existing = this.generatedPart('help')
    const hint = resolveLumenSectionHelp(
      this.getAttribute('help'),
      this.getAttribute('help-label'),
      this.getAttribute('help-mode')
    )

    if (!hint || this.authoredPart('section-header-help', existing)) {
      this.removeGenerated('help')

      return
    }

    const doc = this.ownerDocument
    const wrapper = existing ?? doc.createElement('div')

    wrapper.className = 'ui-section-header__help'
    wrapper.dataset.slot = 'section-header-help'

    const trigger = wrapper.querySelector(hint.inline ? 'summary' : 'button')
    const panel = wrapper.querySelector(hint.inline ? 'p' : '[popover]')

    if (trigger && panel) {
      if (trigger.textContent !== hint.label) trigger.textContent = hint.label
      if (panel.textContent !== hint.text) panel.textContent = hint.text
    } else if (hint.inline) {
      const details = doc.createElement('details')
      const summary = doc.createElement('summary')
      const paragraph = doc.createElement('p')

      summary.textContent = hint.label
      paragraph.textContent = hint.text
      details.append(summary, paragraph)
      wrapper.replaceChildren(details)
    } else {
      const button = doc.createElement('button')
      const popover = doc.createElement('div')

      sectionHelpSequence += 1
      popover.id = `ui-element-section-help-${sectionHelpSequence}`
      popover.setAttribute('popover', 'auto')
      popover.textContent = hint.text
      button.type = 'button'
      button.textContent = hint.label
      button.setAttribute('popovertarget', popover.id)
      wrapper.replaceChildren(button, popover)
    }

    if (!wrapper.parentElement) this.content().append(wrapper)
    this.setGeneratedPart('help', wrapper)
  }

  protected override syncExtraParts(): void {
    this.syncHelp()

    const generated = this.generatedPart('count')
    const text = readLumenTextAttribute(this, 'count')
    const title = this.querySelector<HTMLElement>('[data-slot="section-header-title"]')

    if (!title || text === undefined || this.authoredPart('section-header-count', generated)) {
      this.removeGenerated('count')

      return
    }

    const count = generated ?? this.ownerDocument.createElement('span')
    const open = this.ownerDocument.createElement('span')
    const close = this.ownerDocument.createElement('span')

    count.className = 'ui-section-header__count'

    count.dataset.slot = 'section-header-count'

    open.className = 'ui-sr-only'

    open.textContent = ' ('

    close.className = 'ui-sr-only'

    close.textContent = ')'

    count.replaceChildren(open, this.ownerDocument.createTextNode(text), close)

    if (count.parentElement !== title) title.append(count)

    this.setGeneratedPart('count', count)
  }
}

export const lumenHeroElementConfig = {
  attributeClasses: {
    layout: {
      centered: 'ui-hero--centered',
      split: 'ui-hero--split'
    }
  },
  baseClassName: 'ui-hero',
  defaults: { 'data-slot': 'hero', layout: 'split' },
  observedAttributes: [...headerTextAttributes, 'layout'],
  tagName: 'lumen-hero'
} as const satisfies LumenElementConfig

let nextHeroId = 0

/**
 * Landing hero. Author `hero-content` (holding `hero-eyebrow`, an h1-h6 `hero-title`,
 * `hero-description`, `hero-actions`, a `hero-footnote` block, and `hero-body`) and
 * `hero-aside` children, or set `heading`, `eyebrow`, `description`, and
 * `heading-level` to generate the text parts. Exposes a region named by its
 * `hero-title` heading so it behaves like a labelled `<section>`; author-supplied
 * `role` and `aria-labelledby` win.
 */
export class LumenHeroElement extends LumenHeaderLayoutElement {
  static override config: LumenElementConfig = lumenHeroElementConfig
  protected readonly defaultHeadingLevel = 1
  protected readonly partPrefix = 'hero'
  #observer: MutationObserver | undefined
  #ownsLabel = false

  override connectedCallback() {
    super.connectedCallback()

    this.#syncLayout()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    this.#syncLayout()
  }

  override disconnectedCallback() {
    this.#observer?.disconnect()

    this.#observer = undefined

    super.disconnectedCallback()
  }

  protected override afterParse(): void {
    this.#syncLabel()

    this.#observer?.disconnect()

    if (typeof MutationObserver === 'undefined') return

    this.#observer = new MutationObserver(() => {
      this.#syncLabel()
    })

    this.#observer.observe(this, { childList: true, subtree: true })
  }

  protected override afterAttributeChange(): void {
    this.#syncLabel()
  }

  /** Unknown layouts fall back to `split`, matching the Astro and React adapters. */
  #syncLayout() {
    const layout = resolveLumenHeroLayout(this.getAttribute('layout'))

    this.classList.toggle('ui-hero--split', layout === 'split')

    this.classList.toggle('ui-hero--centered', layout === 'centered')

    this.dataset.layout = layout
  }

  #syncLabel() {
    const title = this.querySelector<HTMLElement>('[data-slot="hero-title"]')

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
      nextHeroId += 1

      title.id = `${this.id || `lumen-hero-${nextHeroId}`}-title`
    }

    if (this.getAttribute('aria-labelledby') !== title.id) this.setAttribute('aria-labelledby', title.id)

    if (!this.hasAttribute('role')) this.setAttribute('role', 'region')

    this.#ownsLabel = true
  }
}

export const defineLumenPageHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenPageHeaderElementConfig, LumenPageHeaderElement, registry)
}

export const defineLumenSectionHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSectionHeaderElementConfig, LumenSectionHeaderElement, registry)
}

export const defineLumenHero = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenHeroElementConfig, LumenHeroElement, registry)
}
