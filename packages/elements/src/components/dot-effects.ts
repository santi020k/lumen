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

export const lumenDotSceneElementConfig = {
  baseClassName: 'ui-dot-scene',
  defaults: { 'data-slot': 'dot-scene', 'aria-hidden': 'true' },
  observedAttributes: ['config', 'paused', 'position'],

  tagName: 'lumen-dot-scene'
} as const satisfies LumenElementConfig

abstract class DotProjectElement extends LumenDotElement {
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'config', this.getAttribute('config') ?? undefined)
  }

  override attributeChangedCallback(name?: string): void {
    super.attributeChangedCallback()
    if (name === 'paused' || name === 'position') setDotData(this, name, this.getAttribute(name) ?? undefined)
  }
}

export class LumenDotSceneElement extends DotProjectElement {
  static override config = lumenDotSceneElementConfig
}

export const lumenDotSequenceElementConfig = {
  baseClassName: 'ui-dot-sequence',
  defaults: { 'data-slot': 'dot-sequence', 'aria-hidden': 'true' },
  observedAttributes: ['config', 'paused', 'position'],

  tagName: 'lumen-dot-sequence'
} as const satisfies LumenElementConfig

export class LumenDotSequenceElement extends DotProjectElement {
  static override config = lumenDotSequenceElementConfig
}

export const lumenDotGeometryElementConfig = {
  baseClassName: 'ui-dot-geometry',
  defaults: { 'data-slot': 'dot-geometry', 'aria-hidden': 'true' },
  observedAttributes: ['config'],

  tagName: 'lumen-dot-geometry'
} as const satisfies LumenElementConfig

export class LumenDotGeometryElement extends LumenDotElement {
  static override config = lumenDotGeometryElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'config', this.getAttribute('config') ?? undefined)
  }
}

export const lumenDotAudioElementConfig = {
  baseClassName: 'ui-dot-audio',
  defaults: { 'data-slot': 'dot-audio', 'aria-hidden': 'true' },
  observedAttributes: ['config'],

  tagName: 'lumen-dot-audio'
} as const satisfies LumenElementConfig

export class LumenDotAudioElement extends LumenDotElement {
  static override config = lumenDotAudioElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'config', this.getAttribute('config') ?? undefined)
  }
}

export const lumenDotPhysicsElementConfig = {
  baseClassName: 'ui-dot-physics',
  defaults: { 'data-slot': 'dot-physics', 'aria-hidden': 'true' },
  observedAttributes: ['config'],

  tagName: 'lumen-dot-physics'
} as const satisfies LumenElementConfig

export class LumenDotPhysicsElement extends LumenDotElement {
  static override config = lumenDotPhysicsElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'config', this.getAttribute('config') ?? undefined)
  }
}

export const lumenDotIllustrationElementConfig = {
  baseClassName: 'ui-dot-illustration',
  defaults: { 'data-slot': 'dot-illustration', 'aria-hidden': 'true' },
  observedAttributes: ['config'],

  tagName: 'lumen-dot-illustration'
} as const satisfies LumenElementConfig

export class LumenDotIllustrationElement extends LumenDotElement {
  static override config = lumenDotIllustrationElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'config', this.getAttribute('config') ?? undefined)
  }
}

export const lumenDotGradientElementConfig = {
  baseClassName: 'ui-dot-gradient',
  defaults: { 'data-slot': 'dot-gradient', 'aria-hidden': 'true' },
  observedAttributes: ['config'],

  tagName: 'lumen-dot-gradient'
} as const satisfies LumenElementConfig

export class LumenDotGradientElement extends LumenDotElement {
  static override config = lumenDotGradientElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'config', this.getAttribute('config') ?? undefined)
  }
}

export const lumenDotSignatureElementConfig = {
  baseClassName: 'ui-dot-signature',
  defaults: { 'data-slot': 'dot-signature', 'aria-label': 'Signature', tabindex: '0' },
  observedAttributes: ['config'],
  role: 'application',
  tagName: 'lumen-dot-signature'
} as const satisfies LumenElementConfig

export class LumenDotSignatureElement extends LumenDotElement {
  static override config = lumenDotSignatureElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'config', this.getAttribute('config') ?? undefined)
  }
}

export const lumenAnimationTimelineElementConfig = {
  baseClassName: 'ui-animation-timeline',
  defaults: { 'data-slot': 'animation-timeline' },
  observedAttributes: [],

  tagName: 'lumen-animation-timeline'
} as const satisfies LumenElementConfig

export class LumenAnimationTimelineElement extends LumenDotElement {
  static override config = lumenAnimationTimelineElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    // The host supplies the controls. Keep their focus and state intact.
  }
}

export const lumenKeyframeEditorElementConfig = {
  baseClassName: 'ui-keyframe-editor',
  defaults: { 'data-slot': 'keyframe-editor' },
  observedAttributes: [],

  tagName: 'lumen-keyframe-editor'
} as const satisfies LumenElementConfig

export class LumenKeyframeEditorElement extends LumenDotElement {
  static override config = lumenKeyframeEditorElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    // The host supplies the controls. Keep their focus and state intact.
  }
}

export const lumenGradientEditorElementConfig = {
  baseClassName: 'ui-gradient-editor',
  defaults: { 'data-slot': 'gradient-editor' },
  observedAttributes: [],

  tagName: 'lumen-gradient-editor'
} as const satisfies LumenElementConfig

export class LumenGradientEditorElement extends LumenDotElement {
  static override config = lumenGradientEditorElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    // The host supplies the controls. Keep their focus and state intact.
  }
}

export const lumenCanvasToolbarElementConfig = {
  baseClassName: 'ui-canvas-toolbar',
  defaults: { 'data-slot': 'canvas-toolbar' },
  observedAttributes: [],

  tagName: 'lumen-canvas-toolbar'
} as const satisfies LumenElementConfig

export class LumenCanvasToolbarElement extends LumenDotElement {
  static override config = lumenCanvasToolbarElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    // The host supplies the controls. Keep their focus and state intact.
  }
}

export const lumenPresetGalleryElementConfig = {
  baseClassName: 'ui-preset-gallery',
  defaults: { 'data-slot': 'preset-gallery' },
  observedAttributes: [],

  tagName: 'lumen-preset-gallery'
} as const satisfies LumenElementConfig

export class LumenPresetGalleryElement extends LumenDotElement {
  static override config = lumenPresetGalleryElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    // The host supplies the controls. Keep their focus and state intact.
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

const setDotWord = (root: HTMLElement, value: string) => {
  const current = root.querySelector<HTMLElement>(':scope > [data-dot-word]')
  const label = current ?? root.ownerDocument.createElement('span')
  if (label.textContent !== value) label.textContent = value
  if (!current) {
    label.dataset.dotWord = ''
    root.prepend(label)
  }
}

export const lumenDotCounterElementConfig = {
  baseClassName: 'ui-dot-counter',
  defaults: { 'data-slot': 'dot-counter' },
  observedAttributes: ['value', 'tone'],
  tagName: 'lumen-dot-counter'
} as const satisfies LumenElementConfig

export class LumenDotCounterElement extends LumenDotElement {
  static override config = lumenDotCounterElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setDotWord(this, this.getAttribute('value') ?? '')
  }
}

export const lumenDotDissolveElementConfig = {
  baseClassName: 'ui-dot-dissolve',
  defaults: { 'data-slot': 'dot-dissolve' },
  observedAttributes: ['phase'],
  tagName: 'lumen-dot-dissolve'
} as const satisfies LumenElementConfig

export class LumenDotDissolveElement extends LumenDotElement {
  static override config = lumenDotDissolveElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'phase', this.getAttribute('phase') ?? undefined)
  }
}

export const lumenDotMagnetElementConfig = {
  baseClassName: 'ui-dot-magnet',
  defaults: { 'data-slot': 'dot-magnet' },
  observedAttributes: ['text', 'tone'],
  tagName: 'lumen-dot-magnet'
} as const satisfies LumenElementConfig

export class LumenDotMagnetElement extends LumenDotElement {
  static override config = lumenDotMagnetElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setDotWord(this, this.getAttribute('text') ?? '')
  }
}

export const lumenDotPageTransitionElementConfig = {
  baseClassName: 'ui-dot-page-transition',
  defaults: { 'data-slot': 'dot-page-transition' },
  observedAttributes: ['text', 'from', 'tone'],
  tagName: 'lumen-dot-page-transition'
} as const satisfies LumenElementConfig

export class LumenDotPageTransitionElement extends LumenDotElement {
  static override config = lumenDotPageTransitionElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'from', this.getAttribute('from') ?? undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setDotWord(this, this.getAttribute('text') ?? '')
  }
}

export const lumenDotPosterElementConfig = {
  baseClassName: 'ui-dot-poster',
  defaults: { 'data-slot': 'dot-poster', 'aria-hidden': 'true' },
  observedAttributes: ['seed', 'tone'],
  tagName: 'lumen-dot-poster'
} as const satisfies LumenElementConfig

export class LumenDotPosterElement extends LumenDotElement {
  static override config = lumenDotPosterElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'seed', this.getAttribute('seed') ?? undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotReadingProgressElementConfig = {
  baseClassName: 'ui-dot-reading-progress',
  defaults: { 'data-slot': 'dot-reading-progress', 'aria-hidden': 'true' },
  observedAttributes: ['target', 'tone'],
  tagName: 'lumen-dot-reading-progress'
} as const satisfies LumenElementConfig

export class LumenDotReadingProgressElement extends LumenDotElement {
  static override config = lumenDotReadingProgressElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'target', this.getAttribute('target') ?? undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotRevealElementConfig = {
  baseClassName: 'ui-dot-reveal',
  defaults: { 'data-slot': 'dot-reveal' },
  observedAttributes: ['phase'],
  tagName: 'lumen-dot-reveal'
} as const satisfies LumenElementConfig

export class LumenDotRevealElement extends LumenDotElement {
  static override config = lumenDotRevealElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'phase', this.getAttribute('phase') ?? undefined)
  }
}

export const lumenDotScrambleElementConfig = {
  baseClassName: 'ui-dot-scramble',
  defaults: { 'data-slot': 'dot-scramble' },
  observedAttributes: ['text', 'tone'],
  tagName: 'lumen-dot-scramble'
} as const satisfies LumenElementConfig

export class LumenDotScrambleElement extends LumenDotElement {
  static override config = lumenDotScrambleElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setDotWord(this, this.getAttribute('text') ?? '')
  }
}

export const lumenDotTickerElementConfig = {
  baseClassName: 'ui-dot-ticker',
  defaults: { 'data-slot': 'dot-ticker' },
  observedAttributes: ['text', 'speed', 'tone'],
  tagName: 'lumen-dot-ticker'
} as const satisfies LumenElementConfig

export class LumenDotTickerElement extends LumenDotElement {
  static override config = lumenDotTickerElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'speed', this.getAttribute('speed') ?? undefined)
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setDotWord(this, this.getAttribute('text') ?? '')
  }
}

export const lumenDotTypographyElementConfig = {
  baseClassName: 'ui-dot-typography',
  defaults: { 'data-slot': 'dot-typography' },
  observedAttributes: ['text', 'tone'],
  tagName: 'lumen-dot-typography'
} as const satisfies LumenElementConfig

export class LumenDotTypographyElement extends LumenDotElement {
  static override config = lumenDotTypographyElementConfig
  protected readonly binder = 'bindLumenDotEffect'
  protected override render(): void {
    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
    setDotWord(this, this.getAttribute('text') ?? '')
  }
}
