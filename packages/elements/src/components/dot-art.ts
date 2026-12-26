import { normalizeLumenDotCount, normalizeLumenDotTone } from '@santi020k/lumen-core'

import { type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'

import { isDotOptionOn, LumenDotElement, setDotData } from './dots.js'

const svgNamespace = 'http://www.w3.org/2000/svg'

export const lumenDotCursorElementConfig = {
  baseClassName: 'ui-dot-cursor',
  defaults: { 'data-slot': 'dot-cursor' },
  observedAttributes: ['tone'],
  tagName: 'lumen-dot-cursor'
} as const satisfies LumenElementConfig

export class LumenDotCursorElement extends LumenDotElement {
  static override config = lumenDotCursorElementConfig
  protected readonly binder = 'bindLumenDotCursor'

  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotTextElementConfig = {
  baseClassName: 'ui-dot-text ui-dot-shape',
  defaults: { 'data-slot': 'dot-text' },
  observedAttributes: ['count', 'interactive', 'reveal', 'text', 'tone'],
  tagName: 'lumen-dot-text'
} as const satisfies LumenElementConfig

export class LumenDotTextElement extends LumenDotElement {
  static override config = lumenDotTextElementConfig
  protected readonly binder = 'bindLumenDotShape'

  protected override render(): void {
    setDotData(this, 'count', normalizeLumenDotCount(this.getAttribute('count'))?.toString())
    setDotData(this, 'interactive', isDotOptionOn(this, 'interactive') ? '' : undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setDotData(this, 'dot-reveal', this.getAttribute('reveal') === 'rise' ? 'rise' : 'sweep')

    const current = this.querySelector<HTMLElement>(':scope > .ui-dot-shape__text')
    const line = current ?? this.ownerDocument.createElement('span')
    const text = this.getAttribute('text') ?? ''

    if (line.textContent !== text) line.textContent = text
    if (!current) {
      line.className = 'ui-dot-shape__text'
      line.dataset.slot = 'dot-text-value'
      this.prepend(line)
    }
  }
}

export const lumenDotMorphElementConfig = {
  baseClassName: 'ui-dot-morph ui-dot-shape',
  defaults: { 'data-slot': 'dot-morph' },
  observedAttributes: ['count', 'interactive', 'label', 'path', 'tone', 'view-box'],
  role: 'img',
  tagName: 'lumen-dot-morph'
} as const satisfies LumenElementConfig

export class LumenDotMorphElement extends LumenDotElement {
  static override config = lumenDotMorphElementConfig
  protected readonly binder = 'bindLumenDotShape'

  protected override render(): void {
    const count = normalizeLumenDotCount(this.getAttribute('count') ?? 640)

    setDotData(this, 'count', count?.toString())
    setDotData(this, 'interactive', isDotOptionOn(this, 'interactive') ? '' : undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setAttributeIfChanged(this, 'aria-label', this.getAttribute('label'))

    const current = this.querySelector<SVGSVGElement>(':scope > svg[data-slot="dot-morph-mark"]')
    const mark = current ?? this.ownerDocument.createElementNS(svgNamespace, 'svg')
    const path = mark.querySelector('path') ?? this.ownerDocument.createElementNS(svgNamespace, 'path')

    setAttributeIfChanged(mark, 'viewBox', this.getAttribute('view-box') ?? '0 0 24 24')
    setAttributeIfChanged(path, 'd', this.getAttribute('path') ?? '')

    if (!current) {
      mark.setAttribute('aria-hidden', 'true')
      mark.setAttribute('fill', 'currentColor')
      mark.setAttribute('data-slot', 'dot-morph-mark')
      path.setAttribute('fill-rule', 'evenodd')
      mark.append(path)
      this.prepend(mark)
    }
  }
}
