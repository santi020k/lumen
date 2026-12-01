import { resolveLumenCitationHref } from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

const node = <K extends keyof HTMLElementTagNameMap>(
  root: HTMLElement,
  tag: K,
  className = ''
): HTMLElementTagNameMap[K] => {
  const element = root.ownerDocument.createElement(tag)

  if (className) element.className = className

  return element
}

const booleanAttribute = (root: HTMLElement, name: string): boolean =>
  root.hasAttribute(name) && root.getAttribute(name) !== 'false'
const textAttribute = (root: HTMLElement, name: string): string => root.getAttribute(name)?.trim() ?? ''
let captionSequence = 0

interface TestimonialParts {
  blockquote: HTMLQuoteElement
  caption: HTMLDivElement
  mark: HTMLSpanElement
}

export const lumenTestimonialElementConfig = {
  baseClassName: 'ui-testimonial',
  observedAttributes: [
    'author',
    'author-role',
    'avatar-src',
    'cite',
    'context',
    'featured',
    'initials',
    'quote',
    'quote-lang'
  ],
  role: 'figure',
  tagName: 'lumen-testimonial'
} as const satisfies LumenElementConfig

/**
 * Light-DOM testimonial. Existing children become the quote unless `quote` supplies plain text.
 * The host exposes a figure role named by its caption, because `<figcaption>` is valid only in `<figure>`.
 */
export class LumenTestimonialElement extends LumenElement {
  static override config = lumenTestimonialElementConfig
  private observer: MutationObserver | undefined
  private parseWait: AbortController | undefined
  private parts: TestimonialParts | undefined
  private quoteNodes: Node[] = []

  override connectedCallback(): void {
    super.connectedCallback()

    // A synchronous define in <head> or a streamed response can upgrade before the parser appends
    // the quote children, so capture them once the document has finished parsing.
    if (!this.parts && this.ownerDocument.readyState === 'loading') {
      this.waitForParse()

      return
    }

    this.render()

    this.observe()
  }

  override disconnectedCallback(): void {
    this.parseWait?.abort()

    this.parseWait = undefined

    this.observer?.disconnect()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.parts) this.render()
  }

  private waitForParse(): void {
    if (this.parseWait) return

    const wait = new AbortController()

    this.parseWait = wait

    this.ownerDocument.addEventListener(
      'DOMContentLoaded',
      () => {
        this.parseWait = undefined

        if (!this.isConnected) return

        this.render()

        this.observe()
      },
      { once: true, signal: wait.signal }
    )
  }

  /** Moves children appended after the upgrade into the quote, keeping the generated structure intact. */
  private observe(): void {
    if (typeof MutationObserver === 'undefined') return

    this.observer ??= new MutationObserver(records => {
      this.adoptQuoteNodes(records)
    })

    this.observer.observe(this, { childList: true })
  }

  private adoptQuoteNodes(records: readonly MutationRecord[]): void {
    const parts = this.parts

    if (!parts) return

    const generated = new Set<Node>([parts.mark, parts.blockquote, parts.caption])
    const quoted = this.getAttribute('quote') !== null

    for (const record of records) {
      for (const added of record.addedNodes) {
        if (added.parentNode !== this || generated.has(added)) continue

        this.quoteNodes.push(added)

        // A `quote` attribute owns the visible text; keep late children for when it is removed.
        if (quoted) this.removeChild(added)
        else parts.blockquote.append(added)
      }
    }
  }

  private create(): TestimonialParts {
    this.quoteNodes = [...this.childNodes]

    const mark = node(this, 'span', 'ui-testimonial__mark')

    mark.setAttribute('aria-hidden', 'true')

    mark.textContent = '“'

    const blockquote = node(this, 'blockquote', 'ui-testimonial__quote')
    const caption = node(this, 'div', 'ui-testimonial__caption')

    captionSequence += 1

    caption.id = this.id ? `${this.id}-caption` : `lumen-testimonial-caption-${captionSequence}`

    this.replaceChildren(mark, blockquote, caption)

    return { blockquote, caption, mark }
  }

  private render(): void {
    this.parts ??= this.create()

    const { blockquote, caption } = this.parts
    const quote = this.getAttribute('quote')

    if (quote === null) blockquote.replaceChildren(...this.quoteNodes)
    else blockquote.textContent = quote

    const cite = resolveLumenCitationHref(this.getAttribute('cite') ?? '')

    if (cite) blockquote.setAttribute('cite', cite)
    else blockquote.removeAttribute('cite')

    const lang = textAttribute(this, 'quote-lang')

    if (lang) blockquote.lang = lang
    else blockquote.removeAttribute('lang')

    if (booleanAttribute(this, 'featured')) this.dataset.featured = 'true'
    else delete this.dataset.featured

    caption.replaceChildren(...this.captionContent())

    this.setAttribute('aria-labelledby', caption.id)
  }

  private captionContent(): HTMLElement[] {
    const content: HTMLElement[] = []
    const avatarSrc = textAttribute(this, 'avatar-src')
    const initials = textAttribute(this, 'initials')

    if (avatarSrc || initials) {
      const avatar = node(this, 'span', 'ui-avatar ui-testimonial__avatar')

      avatar.setAttribute('aria-hidden', 'true')

      if (avatarSrc) {
        const image = node(this, 'img')

        image.alt = ''

        image.src = avatarSrc

        avatar.append(image)
      } else {
        const fallback = node(this, 'span')

        fallback.textContent = initials

        avatar.append(fallback)
      }

      content.push(avatar)
    }

    const identity = node(this, 'span', 'ui-testimonial__identity')
    const author = node(this, 'span', 'ui-testimonial__author')

    author.textContent = textAttribute(this, 'author')

    identity.append(author)

    const role = textAttribute(this, 'author-role')

    if (role) {
      const roleText = node(this, 'span', 'ui-testimonial__role')

      roleText.textContent = role

      identity.append(roleText)
    }

    content.push(identity)

    const context = textAttribute(this, 'context')

    if (context) {
      const contextText = node(this, 'span', 'ui-testimonial__context')

      contextText.textContent = context

      content.push(contextText)
    }

    return content
  }
}

export const defineLumenTestimonial = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenTestimonialElementConfig, LumenTestimonialElement, registry)
}

export const lumenTestimonialGroupElementConfig = {
  baseClassName: 'ui-testimonial-group',
  observedAttributes: ['label', 'layout'],
  tagName: 'lumen-testimonial-group'
} as const satisfies LumenElementConfig

/** Layout container for `lumen-testimonial` children. Spotlight features the first child. */
export class LumenTestimonialGroupElement extends LumenElement {
  static override config = lumenTestimonialGroupElementConfig
  private observer: MutationObserver | undefined
  private ownsLabel = false
  private ownsRole = false

  override connectedCallback(): void {
    super.connectedCallback()

    this.render()

    this.updateCount()

    if (!this.observer && typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(() => {
        this.updateCount()
      })
    }

    this.observer?.observe(this, { childList: true })
  }

  override disconnectedCallback(): void {
    this.observer?.disconnect()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.render()
  }

  private render(): void {
    this.dataset.layout = this.getAttribute('layout') === 'grid' ? 'grid' : 'spotlight'

    const label = textAttribute(this, 'label')

    if (label) {
      this.setAttribute('aria-label', label)

      this.ownsLabel = true

      if (!this.hasAttribute('role') || this.ownsRole) {
        this.setAttribute('role', 'region')

        this.ownsRole = true
      }

      return
    }

    if (this.ownsLabel) this.removeAttribute('aria-label')

    if (this.ownsRole) this.removeAttribute('role')

    this.ownsLabel = false

    this.ownsRole = false
  }

  private updateCount(): void {
    const count = this.childElementCount

    this.style.setProperty('--ui-testimonial-count', String(count))

    this.style.setProperty('--ui-testimonial-rows', String(Math.max(1, count - 1)))
  }
}

export const defineLumenTestimonialGroup = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenTestimonialGroupElementConfig, LumenTestimonialGroupElement, registry)
}
