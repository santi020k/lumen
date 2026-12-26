import { normalizeLumenDotTone } from '@santi020k/lumen-core'

import { type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'
import { syncLumenLiquid } from '../liquid.js'
import { LumenDotElement, setDotData } from './dots.js'

export const lumenDotBorderElementConfig = {
  baseClassName: 'ui-dot-border',
  defaults: { 'data-slot': 'dot-border' },
  observedAttributes: ['tone'],
  tagName: 'lumen-dot-border'
} as const satisfies LumenElementConfig

export class LumenDotBorderElement extends LumenDotElement {
  static override config = lumenDotBorderElementConfig
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotBurstElementConfig = {
  baseClassName: 'ui-dot-burst',
  defaults: { 'data-slot': 'dot-burst' },
  observedAttributes: ['tone'],
  tagName: 'lumen-dot-burst'
} as const satisfies LumenElementConfig

export class LumenDotBurstElement extends LumenDotElement {
  static override config = lumenDotBurstElementConfig
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotConstellationElementConfig = {
  baseClassName: 'ui-dot-constellation',
  defaults: { 'data-slot': 'dot-constellation' },
  observedAttributes: ['tone'],
  tagName: 'lumen-dot-constellation'
} as const satisfies LumenElementConfig

export class LumenDotConstellationElement extends LumenDotElement {
  static override config = lumenDotConstellationElementConfig
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotDrawingElementConfig = {
  baseClassName: 'ui-dot-drawing',
  defaults: { 'data-slot': 'dot-drawing', tabindex: '0' },
  observedAttributes: ['label', 'value', 'tone'],
  role: 'application',
  tagName: 'lumen-dot-drawing'
} as const satisfies LumenElementConfig

export class LumenDotDrawingElement extends LumenDotElement {
  static override config = lumenDotDrawingElementConfig
  #value: string | null | undefined
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setAttributeIfChanged(this, 'aria-label', this.getAttribute('label'))
    const value = this.getAttribute('value')

    if (value !== this.#value) {
      this.#value = value
      setDotData(this, 'value', value ?? undefined)
    }
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotScrollElementConfig = {
  baseClassName: 'ui-dot-scroll',
  defaults: { 'data-slot': 'dot-scroll', 'aria-hidden': 'true' },
  observedAttributes: ['paths', 'progress', 'tone'],
  tagName: 'lumen-dot-scroll'
} as const satisfies LumenElementConfig

export class LumenDotScrollElement extends LumenDotElement {
  static override config = lumenDotScrollElementConfig
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setDotData(this, 'paths', this.getAttribute('paths') ?? undefined)
    setDotData(this, 'progress', this.getAttribute('progress') ?? undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotSpectrumElementConfig = {
  baseClassName: 'ui-dot-spectrum',
  defaults: { 'data-slot': 'dot-spectrum', 'aria-hidden': 'true' },
  observedAttributes: ['speed', 'tone'],
  tagName: 'lumen-dot-spectrum'
} as const satisfies LumenElementConfig

export class LumenDotSpectrumElement extends LumenDotElement {
  static override config = lumenDotSpectrumElementConfig
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setDotData(this, 'speed', this.getAttribute('speed') ?? undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotTrailElementConfig = {
  baseClassName: 'ui-dot-trail',
  defaults: { 'data-slot': 'dot-trail', 'aria-hidden': 'true' },
  observedAttributes: ['path', 'tone'],
  tagName: 'lumen-dot-trail'
} as const satisfies LumenElementConfig

export class LumenDotTrailElement extends LumenDotElement {
  static override config = lumenDotTrailElementConfig
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setDotData(this, 'path', this.getAttribute('path') ?? undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotTransitionElementConfig = {
  baseClassName: 'ui-dot-transition',
  defaults: { 'data-slot': 'dot-transition' },
  observedAttributes: ['phase', 'liquid'],
  tagName: 'lumen-dot-transition'
} as const satisfies LumenElementConfig

export class LumenDotTransitionElement extends LumenDotElement {
  static override config = lumenDotTransitionElementConfig
  protected readonly binder = 'bindLumenDotEffect'

  protected override render(): void {
    setDotData(this, 'phase', this.getAttribute('phase') ?? undefined)

    // The binder reads `data-ui-liquid` live, so a change needs no restart.
    syncLumenLiquid(this)
  }
}
