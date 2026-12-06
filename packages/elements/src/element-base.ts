import { composeClassName } from '@santi020k/lumen-core/tokens'

export type LumenCustomElementRegistry = Pick<CustomElementRegistry, 'define' | 'get'>

export interface LumenElementConfig {
  attributeClasses?: Record<string, Record<string, string>>
  baseClassName: string
  defaults?: Record<string, string>
  observedAttributes?: readonly string[]
  role?: string
  tagName: string
}

export type LumenElementConstructor = CustomElementConstructor & {
  config: LumenElementConfig
}

/** The classes each element last applied, and the node that received them, so a target change cleans up. */
const appliedClassNames = new WeakMap<HTMLElement, { classNames: string[]; target: HTMLElement }>()

const mergeClassNames = (...classNames: (boolean | string | null | undefined)[]) =>
  composeClassName(...classNames)
    .split(/\s+/)
    .filter(Boolean)

export class LumenElement extends HTMLElement {
  static config: LumenElementConfig

  static get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: `this` resolves to the subclass, whose own config declares its attributes.
    const { attributeClasses = {}, observedAttributes = [] } = this.config

    // Attributes that select a class stay observed, so the class follows later changes.
    return [...new Set([...observedAttributes, ...Object.keys(attributeClasses)])]
  }

  connectedCallback() {
    this.applyDefaults()

    this.applyClassNames()
  }

  disconnectedCallback() {
    /* Subclasses clean up behavior listeners when needed. */
  }

  attributeChangedCallback(_name?: string, _previousValue?: string | null, _value?: string | null) {
    this.applyClassNames()
  }

  protected get config() {
    return (this.constructor as typeof LumenElement).config
  }

  /** The node that carries the component classes. An element that wraps a native surface returns it. */
  protected get classNameTarget(): HTMLElement {
    return this
  }

  private applyDefaults() {
    for (const [name, value] of Object.entries(this.config.defaults ?? {})) {
      if (!this.hasAttribute(name)) {
        this.setAttribute(name, value)
      }
    }

    if (this.config.role && !this.hasAttribute('role')) {
      this.setAttribute('role', this.config.role)
    }
  }

  private applyClassNames() {
    const previous = appliedClassNames.get(this)

    if (previous) previous.target.classList.remove(...previous.classNames)

    const classNames = mergeClassNames(this.config.baseClassName)

    for (const [attributeName, classMap] of Object.entries(this.config.attributeClasses ?? {})) {
      const attributeValue = this.hasAttribute(attributeName)
        ? this.getAttribute(attributeName) || 'true'
        : this.config.defaults?.[attributeName]

      const className = attributeValue ? classMap[attributeValue] : undefined

      if (className) {
        classNames.push(...mergeClassNames(className))
      }
    }

    const target = this.classNameTarget

    target.classList.add(...classNames)

    appliedClassNames.set(this, { classNames, target })
  }
}

export const createLumenElementClass = (config: LumenElementConfig): LumenElementConstructor =>
  class extends LumenElement {
    static override config = config
  }

export const defineLumenElement = (
  config: LumenElementConfig,
  element: CustomElementConstructor,
  registry?: LumenCustomElementRegistry
): void => {
  const targetRegistry = registry ?? (typeof customElements === 'undefined' ? undefined : customElements)

  if (targetRegistry && !targetRegistry.get(config.tagName)) {
    targetRegistry.define(config.tagName, element)
  }
}
