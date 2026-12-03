import {
  formatLumenNumber,
  type LumenMeterRange,
  lumenFormattedNumberFallback,
  parseLumenNumber,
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
import { readLumenTextAttribute, whenLumenChildrenParsed } from '../parse-ready.js'

export const lumenMeterElementConfig = {
  baseClassName: 'ui-meter',
  defaults: { 'data-slot': 'meter' },
  observedAttributes: ['high', 'locale', 'low', 'max', 'min', 'optimum', 'segments', 'value', 'value-label'],
  role: 'meter',
  tagName: 'lumen-meter'
} as const satisfies LumenElementConfig

/** The native `<meter>` gauge region the value falls in, which picks the fill color. */
type LumenMeterRegion = 'even-less-good' | 'optimum' | 'suboptimum'

interface LumenMeterThresholds {
  high: string | null
  low: string | null
  optimum: string | null
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

/**
 * Applies the HTML `<meter>` region rules. `low` defaults to `min` and `high` to `max`, both clamp
 * into the range with `high` never below `low`, and `optimum` defaults to the midpoint. When the
 * optimum sits between `low` and `high`, that band is optimum and the rest suboptimum; otherwise the
 * band on the optimum's side is optimum, the middle band suboptimum, and the far band even less good.
 */
const resolveMeterRegion = (range: LumenMeterRange, thresholds: LumenMeterThresholds): LumenMeterRegion => {
  const { max, min, value } = range
  const low = clamp(parseLumenNumber(thresholds.low) ?? min, min, max)
  const high = clamp(parseLumenNumber(thresholds.high) ?? max, low, max)
  const optimum = clamp(parseLumenNumber(thresholds.optimum) ?? (min + max) / 2, min, max)

  if (optimum < low) {
    if (value <= low) return 'optimum'

    return value <= high ? 'suboptimum' : 'even-less-good'
  }

  if (optimum > high) {
    if (value >= high) return 'optimum'

    return value >= low ? 'suboptimum' : 'even-less-good'
  }

  return value >= low && value <= high ? 'optimum' : 'suboptimum'
}

/**
 * A measurement within a known range. Reads `value`, `min` (default 0), and `max` (default 100),
 * mirrors them to `aria-value*`, and paints a `meter-fill` part. `low`, `high`, and `optimum` work
 * as on the native `<meter>`: `data-state` names the region the value falls in, `optimum`,
 * `suboptimum`, or `even-less-good`, and the fill takes the brand, warning, or danger color.
 * `segments` draws one mark per slot (2-24) and reads as "3 of 5"; `value-label` localizes that
 * text. An authored `aria-valuetext` is kept.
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

    this.dataset.state = resolveMeterRegion(range, {
      high: this.getAttribute('high'),
      low: this.getAttribute('low'),
      optimum: this.getAttribute('optimum')
    })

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

export const lumenStatElementConfig = {
  attributeClasses: {
    variant: {
      accent: 'ui-stat--accent',
      bare: 'ui-stat--bare',
      glass: 'ui-stat--glass'
    },
    tone: {
      brand: 'ui-stat--tone-brand',
      danger: 'ui-stat--tone-danger',
      success: 'ui-stat--tone-success',
      warning: 'ui-stat--tone-warning'
    }
  },
  baseClassName: 'ui-stat',
  defaults: { 'data-slot': 'stat', variant: 'default' },
  observedAttributes: ['label', 'value', 'variant', 'tone'],
  tagName: 'lumen-stat'
} as const satisfies LumenElementConfig

/** Attribute text fills missing parts; authored parts and supporting children remain application-owned. */
export class LumenStatElement extends LumenElement {
  static override config: LumenElementConfig = lumenStatElementConfig
  private readonly generated = new Map<'label' | 'value', HTMLElement>()
  private parseWait: AbortController | undefined
  private parsed = false

  override connectedCallback(): void {
    super.connectedCallback()

    if (this.parsed) {
      this.syncParts()

      return
    }

    this.parseWait?.abort()

    this.parseWait = whenLumenChildrenParsed(this, () => {
      this.parseWait = undefined

      if (!this.isConnected) return

      this.parsed = true

      this.syncParts()
    })
  }

  override disconnectedCallback(): void {
    this.parseWait?.abort()

    this.parseWait = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.parsed && this.isConnected && previousValue !== value) this.syncParts()
  }

  private syncParts(): void {
    for (const part of ['label', 'value'] as const) {
      const previous = this.generated.get(part)
      const authored = Array.from(
        this.querySelectorAll<HTMLElement>(`lumen-stat-${part}, [data-slot="stat-${part}"], .ui-stat-${part}`)
      ).some(node => node !== previous && node.closest('lumen-stat') === this)
      const text = readLumenTextAttribute(this, part)

      if (authored || text === undefined) {
        previous?.remove()

        this.generated.delete(part)

        continue
      }

      const node = previous ?? this.ownerDocument.createElement('div')

      node.className = `ui-stat-${part}`

      node.dataset.slot = `stat-${part}`

      node.textContent = text

      this.generated.set(part, node)
    }

    // Reinsert only owned parts, in label/value order, ahead of supporting content.
    const label = this.generated.get('label')
    const value = this.generated.get('value')

    if (value) {
      const authoredLabel = this.querySelector(
        ':scope > :is(lumen-stat-label, [data-slot="stat-label"], .ui-stat-label)'
      )

      if (authoredLabel && authoredLabel !== label) authoredLabel.after(value)
      else this.prepend(value)
    }

    if (label) this.prepend(label)
  }
}

export const defineLumenStat = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenStatElementConfig, LumenStatElement, registry)
}
