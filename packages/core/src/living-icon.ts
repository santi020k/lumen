import type { LumenIconName } from './icon-packs.js'

/**
 * Living Icons: an opt-in, layered state for the existing `Icon` component.
 *
 * API summary (Astro, React and Elements share it; no new registry entry):
 *
 * - `living`: a preset name (`copy`, `download`, `play`, `bookmark`, `microphone`) or an ordered list
 *   of two to four existing catalog icon names, such as `['sun', 'moon']`. Without `living`, `Icon`
 *   renders exactly as before.
 * - `state`: the preset state to show (see `lumenLivingIconStates`). For an icon list, the index of
 *   the icon to show, or its name. An unknown value falls back to the first state.
 * - `progress`: `0` to `100`. The `download` preset draws it as a ring while in its `progress`
 *   state; without it the ring spins as an indeterminate indicator.
 * - `paused`: freezes looping motion (spinner, pulse) while keeping state changes visible.
 * - `transition`: for icon lists only, how layers swap: `fade`, `scale` (default), `rotate`,
 *   `slide` (rises in, drops out), `drop` (falls in from above), `draw` (strokes trace in) or `pop`
 *   (springs in). Presets carry purpose-designed transitions.
 *
 * Rendered markup, which the canonical CSS animates without JavaScript timers:
 *
 * ```html
 * <span class="ui-icon ui-icon--living" data-ui-living="copy" data-ui-living-state="copied">
 *   <span class="ui-icon__layer" data-ui-living-enter="scale" data-ui-living-layer="idle"
 *     data-ui-living-name="copy">…svg…</span>
 *   <span class="ui-icon__layer" data-ui-living-enter="draw" data-ui-living-layer="copied"
 *     data-ui-living-name="check">…svg…</span>
 * </span>
 * ```
 *
 * The root's `data-ui-living-state` is the only switch: a layer shows while its space-separated
 * `data-ui-living-layer` list contains that state. Server-rendered markup can change state by
 * setting that attribute (and the `--ui-living-progress` custom property) without re-rendering.
 * Transitions run on CSS properties, so an interrupted change reverses from where it is. Reduced
 * motion and `data-ui-motion="reduce"` remove travel and loops. `paused` stops loops. Layers are decorative;
 * the root keeps `Icon`'s `label` and `decorative` behavior, so name the control's current action.
 *
 * This module holds only names and resolvers. It never imports icon artwork. Frameworks resolve artwork for each layer name the way
 * they already do for `Icon name`.
 */

export const lumenLivingIconPresets = ['copy', 'download', 'play', 'bookmark', 'microphone'] as const

export type LumenLivingIconPreset = (typeof lumenLivingIconPresets)[number]

/** The states of each preset, in their natural order. The first is the default. */
export const lumenLivingIconStates = {
  bookmark: ['idle', 'saved'],
  copy: ['idle', 'copied'],
  download: ['idle', 'progress', 'complete'],
  microphone: ['idle', 'listening', 'processing'],
  play: ['paused', 'playing']
} as const satisfies Readonly<Record<LumenLivingIconPreset, readonly string[]>>

export type LumenLivingIconState<Preset extends LumenLivingIconPreset = LumenLivingIconPreset> =
  (typeof lumenLivingIconStates)[Preset][number]

/** How a layer arrives and leaves. Every value maps to CSS transitions, never keyframes. */
export const lumenLivingIconTransitions = ['fade', 'scale', 'rotate', 'slide', 'drop', 'draw', 'pop'] as const

export type LumenLivingIconTransition = (typeof lumenLivingIconTransitions)[number]

/** Drawing tweaks for one layer: a filled shape, a smaller centered glyph, or a progress ring. */
export type LumenLivingIconVariant = 'filled' | 'inset' | 'meter' | 'track'

/** Motion that repeats while the layer is shown. `paused` and reduced motion stop it. */
export type LumenLivingIconLoop = 'pulse' | 'spin'

export interface LumenLivingIconLayer {
  readonly enter: LumenLivingIconTransition
  readonly loop?: LumenLivingIconLoop
  readonly name: LumenIconName
  /** The states in which this layer shows. */
  readonly states: readonly string[]
  readonly variant?: LumenLivingIconVariant
}

export interface LumenLivingIconDefinition {
  readonly layers: readonly LumenLivingIconLayer[]
  readonly living: LumenLivingIconPreset | 'custom'
  readonly states: readonly string[]
}

/** An icon list holds at most this many layers; extra names are ignored. */
export const lumenLivingIconMaxLayers = 4

export const lumenLivingIconClassName = 'ui-icon--living'
export const lumenLivingIconLayerClassName = 'ui-icon__layer'

export const lumenLivingIconDefinitions: Readonly<Record<LumenLivingIconPreset, LumenLivingIconDefinition>> = {
  // The outline stays put while a filled copy pops into it, so saving reads as filling the mark.
  bookmark: {
    layers: [
      { enter: 'fade', name: 'bookmark', states: ['idle', 'saved'] },
      { enter: 'pop', name: 'bookmark', states: ['saved'], variant: 'filled' }
    ],
    living: 'bookmark',
    states: lumenLivingIconStates.bookmark
  },
  // The sheets shrink away while the check mark traces itself in.
  copy: {
    layers: [
      { enter: 'scale', name: 'copy', states: ['idle'] },
      { enter: 'draw', name: 'check', states: ['copied'] }
    ],
    living: 'copy',
    states: lumenLivingIconStates.copy
  },
  // The tray arrow drops into a ring that fills with progress, and the full ring becomes a check.
  download: {
    layers: [
      { enter: 'slide', name: 'download', states: ['idle'] },
      { enter: 'drop', name: 'arrow-down', states: ['progress'], variant: 'inset' },
      { enter: 'fade', name: 'circle', states: ['progress'], variant: 'track' },
      { enter: 'fade', name: 'circle', states: ['progress'], variant: 'meter' },
      { enter: 'draw', name: 'circle-check', states: ['complete'] }
    ],
    living: 'download',
    states: lumenLivingIconStates.download
  },
  // The microphone starts hearing, its audio lines breathe, then a spinner takes over.
  microphone: {
    layers: [
      { enter: 'scale', name: 'mic', states: ['idle'] },
      { enter: 'scale', loop: 'pulse', name: 'mic-audio-lines', states: ['listening'] },
      { enter: 'fade', loop: 'spin', name: 'loader-circle', states: ['processing'] }
    ],
    living: 'microphone',
    states: lumenLivingIconStates.microphone
  },
  // The glyph turns a quarter while it swaps, so play and pause read as one control.
  play: {
    layers: [
      { enter: 'rotate', name: 'play', states: ['paused'] },
      { enter: 'rotate', name: 'pause', states: ['playing'] }
    ],
    living: 'play',
    states: lumenLivingIconStates.play
  }
}

/** A preset name, or an ordered list of existing icon names to swap between. */
export type LumenLivingIconSource = LumenLivingIconPreset | readonly LumenIconName[]

export interface LumenLivingIconOptions {
  living: LumenLivingIconSource
  paused?: boolean | undefined
  /** `0` to `100`. Values outside are clamped; a non-finite value means indeterminate. */
  progress?: number | string | undefined
  /** A preset state, or for an icon list its index or name. */
  state?: number | string | undefined
  /** Swap motion for an icon list. Ignored by presets. */
  transition?: string | undefined
}

export interface LumenLivingIconResolvedLayer extends LumenLivingIconLayer {
  readonly active: boolean
  /** Attributes for the layer `<span>`, `class` included. */
  readonly attributes: Readonly<Record<string, string>>
  /** A stable key for framework lists. */
  readonly key: string
}

export interface LumenLivingIconResolved {
  readonly layers: readonly LumenLivingIconResolvedLayer[]
  readonly living: LumenLivingIconPreset | 'custom'
  readonly paused: boolean
  readonly progress: number | undefined
  /** `data-ui-living*` attributes for the `Icon` root. Add `lumenLivingIconClassName` to its classes. */
  readonly rootAttributes: Readonly<Record<string, string>>
  /** The root's inline custom property for progress, or `undefined`. */
  readonly rootStyle: Readonly<Record<string, string>> | undefined
  readonly state: string
  readonly states: readonly string[]
}

export const isLumenLivingIconPreset = (value: unknown): value is LumenLivingIconPreset =>
  typeof value === 'string' && (lumenLivingIconPresets as readonly string[]).includes(value)

const isLumenLivingIconTransition = (value: unknown): value is LumenLivingIconTransition =>
  typeof value === 'string' && (lumenLivingIconTransitions as readonly string[]).includes(value)

const isSeparator = (character: string) =>
  character === ',' || character === ' ' || character === '\t' || character === '\n' || character === '\r'

/**
 * Reads an attribute value such as `copy` or `sun moon` (spaces or commas) into a `living` source.
 * Returns `undefined` for an empty value. A linear scan keeps adversarial input cheap.
 */
export const parseLumenLivingIconSource = (value: string | null | undefined): LumenLivingIconSource | undefined => {
  if (!value) return undefined

  const trimmed = value.trim()

  if (isLumenLivingIconPreset(trimmed)) return trimmed

  const names: string[] = []
  let current = ''

  for (const character of trimmed) {
    if (isSeparator(character)) {
      if (current) names.push(current)

      current = ''

      if (names.length >= lumenLivingIconMaxLayers) break
    } else {
      current += character
    }
  }

  if (current && names.length < lumenLivingIconMaxLayers) names.push(current)

  return names.length ? names : undefined
}

/** Clamps progress to `0`–`100`; `undefined` for a missing or non-numeric value. */
export const resolveLumenLivingIconProgress = (value: number | string | null | undefined): number | undefined => {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return undefined

  const number = typeof value === 'number' ? value : Number(value)

  if (!Number.isFinite(number)) return undefined

  return Math.min(100, Math.max(0, number))
}

const createCustomDefinition = (
  names: readonly LumenIconName[],
  transition: LumenLivingIconTransition
): LumenLivingIconDefinition => {
  const layers = names.slice(0, lumenLivingIconMaxLayers).map((name, index) => ({
    enter: transition,
    name,
    states: [String(index)]
  }))

  return { layers, living: 'custom', states: layers.map((_, index) => String(index)) }
}

/** Returns the definition behind a `living` source: a preset's, or one built from an icon list. */
export const getLumenLivingIconDefinition = (
  living: LumenLivingIconSource,
  transition?: LumenLivingIconOptions['transition']
): LumenLivingIconDefinition => {
  if (isLumenLivingIconPreset(living)) return lumenLivingIconDefinitions[living]
  const names: string[] = []

  if (Array.isArray(living)) {
    for (const name of living) {
      if (typeof name === 'string' && name.trim()) names.push(name.trim())
      if (names.length === lumenLivingIconMaxLayers) break
    }
  }
  return createCustomDefinition(names, isLumenLivingIconTransition(transition) ? transition : 'scale')
}

const resolveState = (definition: LumenLivingIconDefinition, state: LumenLivingIconOptions['state']) => {
  const [fallback = '0'] = definition.states

  if (state === undefined || state === null) return fallback

  const value = String(state).trim()

  if (definition.states.includes(value)) return value

  if (definition.living !== 'custom') return fallback

  // An icon list also takes the name of the icon to show.
  const index = definition.layers.findIndex(layer => layer.name === value)

  return index >= 0 ? String(index) : fallback
}

/** Attributes for one layer `<span>`. */
export const resolveLumenLivingIconLayerAttributes = (
  layer: LumenLivingIconLayer
): Readonly<Record<string, string>> => {
  const attributes: Record<string, string> = {
    class: lumenLivingIconLayerClassName,
    'data-ui-living-enter': layer.enter,
    'data-ui-living-layer': layer.states.join(' '),
    'data-ui-living-name': layer.name
  }

  if (layer.variant) attributes['data-ui-living-variant'] = layer.variant

  if (layer.loop) attributes['data-ui-living-loop'] = layer.loop

  return attributes
}

/**
 * Resolves `living`, `state`, `progress`, `paused` and `transition` into the layers to render and the
 * attributes for the `Icon` root. Every framework adapter renders from this result.
 */
export const resolveLumenLivingIcon = (options: LumenLivingIconOptions): LumenLivingIconResolved => {
  const definition = getLumenLivingIconDefinition(options.living, options.transition)
  const state = resolveState(definition, options.state)
  const progress = resolveLumenLivingIconProgress(options.progress)
  const paused = options.paused === true

  const rootAttributes: Record<string, string> = {
    'data-ui-living': definition.living,
    'data-ui-living-state': state
  }

  if (progress !== undefined) rootAttributes['data-ui-living-progress'] = 'determinate'

  if (paused) rootAttributes['data-ui-living-paused'] = ''

  return {
    layers: definition.layers.map((layer, index) => ({
      ...layer,
      active: layer.states.includes(state),
      attributes: resolveLumenLivingIconLayerAttributes(layer),
      key: `${index}-${layer.name}`
    })),
    living: definition.living,
    paused,
    progress,
    rootAttributes,
    rootStyle: progress === undefined ? undefined : { '--ui-living-progress': String(progress) },
    state,
    states: definition.states
  }
}

/** Every distinct icon name a `living` source draws, for preloading artwork. */
export const getLumenLivingIconNames = (living: LumenLivingIconSource): readonly LumenIconName[] => [
  ...new Set(getLumenLivingIconDefinition(living).layers.map(layer => layer.name))
]
