import {
  formatLumenNumber,
  type LumenMeterRange,
  lumenFormattedNumberFallback,
  resolveLumenMeterRange,
  resolveLumenMeterSegments,
  resolveLumenMeterValueText
} from '@santi020k/lumen-core'

import {
  createLumenElementClass,
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenMeterElementConfig = {
  baseClassName: 'ui-meter',
  defaults: { 'data-slot': 'meter' },
  observedAttributes: ['locale', 'max', 'min', 'segments', 'value', 'value-label'],
  role: 'meter',
  tagName: 'lumen-meter'
} as const satisfies LumenElementConfig

/**
 * A measurement within a known range. Reads `value`, `min` (default 0), and `max` (default 100),
 * mirrors them to `aria-value*`, and paints a `meter-fill` part. `segments` draws one mark per
 * slot (2-24) and reads as "3 of 5"; `value-label` localizes that text. An authored
 * `aria-valuetext` is kept.
 */
export class LumenMeterElement extends LumenElement {
  static override config: LumenElementConfig = lumenMeterElementConfig
  #ownsValueText = false

  override connectedCallback(): void {
    super.connectedCallback()

    this.#ownsValueText = this.#ownsValueText || !this.hasAttribute('aria-valuetext')

    this.#update()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && previousValue !== value) this.#update()
  }

  #update(): void {
    const range = resolveLumenMeterRange({
      max: this.getAttribute('max') ?? undefined,
      min: this.getAttribute('min') ?? undefined,
      value: this.getAttribute('value') ?? undefined
    })

    const segments = resolveLumenMeterSegments(this.getAttribute('segments'))

    this.setAttribute('aria-valuemin', String(range.min))

    this.setAttribute('aria-valuemax', String(range.max))

    this.setAttribute('aria-valuenow', String(range.value))

    this.#syncValueText(range, segments)

    this.#syncSegments(segments)

    const span = range.max - range.min

    this.#fill().style.width = `${span > 0 ? ((range.value - range.min) / span) * 100 : 100}%`
  }

  #syncValueText(range: LumenMeterRange, segments: number | undefined): void {
    if (!this.#ownsValueText) return

    const valueText = resolveLumenMeterValueText({
      ...range,
      locale: this.getAttribute('locale') ?? undefined,
      segmented: segments !== undefined,
      valueLabel: this.getAttribute('value-label') ?? undefined
    })

    if (valueText === undefined) this.removeAttribute('aria-valuetext')
    else this.setAttribute('aria-valuetext', valueText)
  }

  #syncSegments(segments: number | undefined): void {
    this.classList.toggle('ui-meter--segmented', segments !== undefined)

    if (segments === undefined) this.style.removeProperty('--ui-meter-segments')
    else this.style.setProperty('--ui-meter-segments', String(segments))
  }

  #fill(): HTMLElement {
    const existing = this.querySelector<HTMLElement>(':scope > [data-slot="meter-fill"]')

    if (existing) return existing

    const fill = this.ownerDocument.createElement('span')

    fill.className = 'ui-meter__fill'

    fill.dataset.slot = 'meter-fill'

    fill.setAttribute('aria-hidden', 'true')

    this.append(fill)

    return fill
  }
}

export const lumenFormattedNumberElementConfig = {
  baseClassName: 'ui-formatted-number',
  defaults: { 'data-slot': 'formatted-number' },
  observedAttributes: [
    'currency',
    'currency-display',
    'currency-name',
    'fallback',
    'format',
    'locale',
    'maximum-fraction-digits',
    'minimum-fraction-digits',
    'notation',
    'sign-display',
    'unit',
    'unit-display',
    'value'
  ],
  tagName: 'lumen-formatted-number'
} as const satisfies LumenElementConfig

/**
 * Display-only number formatted with `Intl.NumberFormat`. The `value` attribute stays the
 * machine-readable number. Compact numbers, units, and ambiguous currency symbols also render a
 * screen-reader-only long reading; invalid values render `fallback` and set `data-invalid`.
 */
export class LumenFormattedNumberElement extends LumenElement {
  static override config: LumenElementConfig = lumenFormattedNumberElementConfig

  override connectedCallback(): void {
    super.connectedCallback()

    this.#render()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && previousValue !== value) this.#render()
  }

  #render(): void {
    const read = (name: string): string | undefined => this.getAttribute(name) ?? undefined

    const formatted = formatLumenNumber(
      read('value'),
      {
        currency: read('currency'),
        currencyDisplay: read('currency-display'),
        currencyName: read('currency-name'),
        format: read('format'),
        locale: read('locale'),
        maximumFractionDigits: read('maximum-fraction-digits'),
        minimumFractionDigits: read('minimum-fraction-digits'),
        notation: read('notation'),
        signDisplay: read('sign-display'),
        unit: read('unit'),
        unitDisplay: read('unit-display')
      },
      read('fallback') ?? lumenFormattedNumberFallback
    )

    this.toggleAttribute('data-invalid', !formatted.valid)

    if (formatted.accessibleText === undefined) {
      this.replaceChildren(formatted.text)

      return
    }

    const text = this.ownerDocument.createElement('span')
    const reading = this.ownerDocument.createElement('span')

    text.setAttribute('aria-hidden', 'true')

    text.dataset.slot = 'formatted-number-text'

    text.textContent = formatted.text

    reading.className = 'ui-sr-only'

    reading.textContent = formatted.accessibleText

    this.replaceChildren(text, reading)
  }
}

/**
 * A responsive row of `lumen-stat` children with `role="group"`. Name it with `aria-label` or
 * `aria-labelledby`. The `dividers` attribute joins the Stats into one framed strip.
 */
export const lumenStatGroupElementConfig = {
  attributeClasses: {
    dividers: { true: 'ui-stat-group--dividers' }
  },
  baseClassName: 'ui-stat-group',
  defaults: { 'data-slot': 'stat-group' },
  role: 'group',
  tagName: 'lumen-stat-group'
} as const satisfies LumenElementConfig

export const LumenStatGroupElement = createLumenElementClass(lumenStatGroupElementConfig)

export const defineLumenMeter = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenMeterElementConfig, LumenMeterElement, registry)
}

export const defineLumenFormattedNumber = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenFormattedNumberElementConfig, LumenFormattedNumberElement, registry)
}

export const defineLumenStatGroup = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenStatGroupElementConfig, LumenStatGroupElement, registry)
}
