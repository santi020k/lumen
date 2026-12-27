/**
 * Layer model for the playground scene studio: the six built-in layers plus up to five inserted
 * component examples, their order, per-layer motion and effects, URL encoding and undo history.
 *
 * Everything here is pure data so it can be tested without a DOM. Inserted layers are keyed by
 * their position in `inserts` (`i0` to `i4`); removing one renumbers the rest.
 */
import { animations } from './scene-options'

export const builtinLayers = ['icon', 'badge', 'progress', 'rating', 'input', 'action'] as const
export type BuiltinLayer = (typeof builtinLayers)[number]

/** Documentation slug for each built-in layer, used by the component docs link. */
export const builtinSlugs: Record<BuiltinLayer, string> = {
  icon: 'icon',
  badge: 'badge',
  progress: 'progress',
  rating: 'rating',
  input: 'input',
  action: 'button'
}

export const maxInserts = 5
export const staggerStepMs = 75
export const loopRestMs = 900

export const easings = [
  ['ease', 'Ease', 'cubic-bezier(.2,.8,.25,1)'],
  ['linear', 'Linear', 'linear'],
  ['ease-in', 'Ease in', 'cubic-bezier(.4,0,1,1)'],
  ['ease-out', 'Ease out', 'cubic-bezier(0,0,.2,1)']
] as const
export type Easing = (typeof easings)[number][0]

export const layerEffects = ['glass', 'glow', 'shadow', 'lift'] as const
export type LayerEffect = (typeof layerEffects)[number]

/**
 * What starts an animation. `entrance` plays when the scene loads or changes, `hover` while the
 * pointer or focus is on the target, `click` on each click, and `visibility` each time the target
 * scrolls into view.
 */
export const triggers = ['entrance', 'hover', 'click', 'visibility'] as const
export type Trigger = (typeof triggers)[number]

export const durationRange = { min: 200, max: 1800, step: 100 } as const
export const delayRange = { min: 0, max: 1500, step: 50 } as const

/** Fields left undefined follow the global motion. */
export interface LayerMotion {
  animation?: string
  delay?: number
  duration?: number
  easing?: Easing
  loop?: boolean
  trigger?: Trigger
}

export interface GlobalMotion {
  animation: string
  delay: number
  duration: number
  easing: Easing
  loop: boolean
  stagger: boolean
  /** Defaults to `entrance`. */
  trigger?: Trigger
}

export interface LayerState {
  effects: Record<string, LayerEffect[]>
  /** Inserted layers the user switched off. Built-in visibility stays in the `layers` parameter. */
  hidden: string[]
  /** Component slugs, duplicates allowed. */
  inserts: string[]
  motion: Record<string, LayerMotion>
  order: string[]
}

export interface PlaybackEntry {
  animation: string
  delay: number
  duration: number
  easing: string
  /** A layer key, or `title` for the card heading. */
  key: string
  loop: boolean
  /**
   * `layer` when the layer sets its own trigger, so hover and click respond to that layer alone.
   * `card` entries follow the global trigger and respond to the whole card.
   */
  scope: 'card' | 'layer'
  trigger: Trigger
}

export interface PlaybackPlan {
  /** Time between restarts of looping entrance entries, or 0 when none loop. */
  cycle: number
  entries: PlaybackEntry[]
  /** Animate the whole card as one piece, as the studio did before layers had their own motion. */
  whole: boolean
}

const maxParamLength = 512
const animationIds: readonly string[] = animations.map(([id]) => id)
const easingIds: readonly string[] = easings.map(([id]) => id)
const triggerIds: readonly string[] = triggers

export const insertKey = (index: number): string => `i${index}`

/** Return the insert index for keys such as `i3`, checked with a linear scan. */
export const insertIndex = (key: string): number => {
  if (key.length < 2 || key.length > 3 || !key.startsWith('i')) return -1

  let value = 0

  for (let index = 1; index < key.length; index += 1) {
    const code = key.charCodeAt(index)

    if (code < 48 || code > 57) return -1

    value = value * 10 + code - 48
  }

  if (key.length === 3 && key[1] === '0') return -1

  return value < maxInserts ? value : -1
}

export const isBuiltinLayer = (key: string): key is BuiltinLayer => builtinLayers.some(id => id === key)

export const layerKeys = (state: { readonly inserts: readonly string[] }): string[] => [
  ...builtinLayers,
  ...state.inserts.map((_, index) => insertKey(index))
]

export const hasLayer = (state: Pick<LayerState, 'inserts'>, key: string): boolean => {
  if (isBuiltinLayer(key)) return true

  const index = insertIndex(key)

  return index >= 0 && index < state.inserts.length
}

export const createLayerState = (): LayerState => ({
  effects: {},
  hidden: [],
  inserts: [],
  motion: {},
  order: [...builtinLayers]
})

/** New components go after the last inserted one, or right below the title. */
const insertPosition = (order: readonly string[]): number => {
  let last = -1

  order.forEach((key, index) => {
    if (insertIndex(key) >= 0) last = index
  })

  return last >= 0 ? last + 1 : Math.min(2, order.length)
}

/** Keep every known key exactly once, in its stored order, and add missing ones where they belong. */
const normalizeOrder = (order: readonly string[], inserts: readonly string[]): string[] => {
  const known = layerKeys({ inserts })
  const result: string[] = []

  for (const key of order) if (known.includes(key) && !result.includes(key)) result.push(key)

  for (const key of known) {
    if (result.includes(key)) continue

    if (isBuiltinLayer(key)) {
      const next = builtinLayers.slice(builtinLayers.indexOf(key) + 1).find(id => result.includes(id))

      result.splice(next ? result.indexOf(next) : result.length, 0, key)
    } else {
      result.splice(insertPosition(result), 0, key)
    }
  }

  return result
}

const clean = (state: LayerState): LayerState => {
  const keys = layerKeys(state)
  const pick = <T>(record: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.entries(record).filter(([key]) => keys.includes(key)))

  return {
    effects: pick(state.effects),
    hidden: state.hidden.filter(
      (key, index, all) => insertIndex(key) >= 0 && keys.includes(key) && all.indexOf(key) === index
    ),
    inserts: [...state.inserts],
    motion: pick(state.motion),
    order: normalizeOrder(state.order, state.inserts)
  }
}

/** Add a component example, or return undefined when five are already inserted. */
export const addInsert = (state: LayerState, slug: string): { key: string; state: LayerState } | undefined => {
  if (state.inserts.length >= maxInserts || !slug) return undefined

  const key = insertKey(state.inserts.length)
  const order = [...state.order]

  order.splice(insertPosition(order), 0, key)

  return { key, state: clean({ ...state, inserts: [...state.inserts, slug], order }) }
}

/** Map an insert key to its key after removing `removed`, or undefined for the removed one. */
export const renumberKey = (key: string, removed: number): string | undefined => {
  const index = insertIndex(key)

  if (index < 0) return key

  if (index === removed) return undefined

  return index > removed ? insertKey(index - 1) : key
}

export const removeInsert = (state: LayerState, key: string): LayerState => {
  const removed = insertIndex(key)

  if (removed < 0 || removed >= state.inserts.length) return state

  const rename = <T>(record: Record<string, T>): Record<string, T> => {
    const result: Record<string, T> = {}

    for (const [name, value] of Object.entries(record)) {
      const next = renumberKey(name, removed)

      if (next) result[next] = value
    }

    return result
  }
  const keys = (list: readonly string[]) =>
    list.map(item => renumberKey(item, removed)).filter((item): item is string => item !== undefined)

  return clean({
    effects: rename(state.effects),
    hidden: keys(state.hidden),
    inserts: state.inserts.filter((_, index) => index !== removed),
    motion: rename(state.motion),
    order: keys(state.order)
  })
}

/** Move a layer to a position in the full order. */
export const moveLayer = (state: LayerState, key: string, to: number): LayerState => {
  const from = state.order.indexOf(key)

  if (from < 0) return state

  const target = Math.max(0, Math.min(state.order.length - 1, Math.round(to)))

  if (target === from) return state

  const order = state.order.filter(item => item !== key)

  order.splice(target, 0, key)

  return { ...state, order }
}

export const stepLayer = (state: LayerState, key: string, delta: number): LayerState =>
  moveLayer(state, key, state.order.indexOf(key) + delta)

export const setInsertHidden = (state: LayerState, key: string, hidden: boolean): LayerState => {
  if (insertIndex(key) < 0 || !hasLayer(state, key)) return state

  const rest = state.hidden.filter(item => item !== key)

  return { ...state, hidden: hidden ? [...rest, key] : rest }
}

const isEmptyMotion = (motion: LayerMotion): boolean => Object.values(motion).every(value => value === undefined)

/** A motion edit. An `undefined` field clears the override so it follows the global motion again. */
type LayerMotionPatch = { [Field in keyof LayerMotion]?: LayerMotion[Field] | undefined }

export const setLayerMotion = (state: LayerState, key: string, patch: LayerMotionPatch): LayerState => {
  if (!hasLayer(state, key)) return state

  const merged = { ...state.motion[key], ...patch }
  const next: LayerMotion = {
    ...(merged.animation === undefined ? {} : { animation: merged.animation }),
    ...(merged.delay === undefined ? {} : { delay: merged.delay }),
    ...(merged.duration === undefined ? {} : { duration: merged.duration }),
    ...(merged.easing === undefined ? {} : { easing: merged.easing }),
    ...(merged.loop === undefined ? {} : { loop: merged.loop }),
    ...(merged.trigger === undefined ? {} : { trigger: merged.trigger })
  }
  const others = Object.fromEntries(Object.entries(state.motion).filter(([item]) => item !== key))
  const motion = isEmptyMotion(next) ? others : { ...others, [key]: next }

  return { ...state, motion }
}

export const setLayerEffect = (state: LayerState, key: string, effect: LayerEffect, on: boolean): LayerState => {
  if (!hasLayer(state, key)) return state

  const current = (state.effects[key] ?? []).filter(item => item !== effect)
  const list = layerEffects.filter(item => (item === effect ? on : current.includes(item)))
  const others = Object.fromEntries(Object.entries(state.effects).filter(([item]) => item !== key))
  const effects = list.length ? { ...others, [key]: list } : others

  return { ...state, effects }
}

export const resolveMotion = (global: GlobalMotion, motion: LayerMotion = {}): Required<LayerMotion> => ({
  animation: motion.animation ?? global.animation,
  delay: motion.delay ?? global.delay,
  duration: motion.duration ?? global.duration,
  easing: motion.easing ?? global.easing,
  loop: motion.loop ?? global.loop,
  trigger: motion.trigger ?? global.trigger ?? 'entrance'
})

export const easingValue = (easing: string): string => easings.find(([id]) => id === easing)?.[2] ?? easings[0][2]

/**
 * Inline `order` values for the layers and the card title. The title sits after the first two
 * layers, matching the original card where the icon and badge share the top row.
 */
export const orderStyles = (order: readonly string[]): { layers: Record<string, number>; title: number } => {
  const layers: Record<string, number> = {}

  order.forEach((key, index) => {
    layers[key] = index < 2 ? index : index + 1
  })

  return { layers, title: Math.min(2, order.length) }
}

/** Time between loop restarts for entries that start together, or 0 when none loop. */
export const cycleOf = (entries: readonly PlaybackEntry[]): number => {
  if (!entries.some(entry => entry.loop)) return 0

  return Math.max(0, ...entries.map(entry => entry.delay + entry.duration)) + loopRestMs
}

/** Visible layers and the title in on-screen order, with their resolved motion. */
export const playbackPlan = (state: LayerState, visible: readonly string[], global: GlobalMotion): PlaybackPlan => {
  const keys = state.order.filter(key => visible.includes(key))
  const sequence = [...keys]

  sequence.splice(state.order.slice(0, 2).filter(key => visible.includes(key)).length, 0, 'title')

  const custom = keys.some(key => state.motion[key] !== undefined)
  const whole = !global.stagger && !custom
  const entries: PlaybackEntry[] = (whole ? ['card'] : sequence).map((key, index) => {
    const motion = resolveMotion(global, state.motion[key])
    const scope = state.motion[key]?.trigger === undefined ? 'card' : 'layer'
    // A layer with its own hover, click or visibility trigger starts on its own, without waiting
    // for its place in the card's stagger.
    const staggered = global.stagger && (scope === 'card' || motion.trigger === 'entrance')

    return {
      animation: motion.animation,
      delay: motion.delay + (staggered ? index * staggerStepMs : 0),
      duration: motion.duration,
      easing: easingValue(motion.easing),
      key,
      loop: motion.loop,
      scope,
      trigger: motion.trigger
    }
  })

  return { cycle: cycleOf(entries.filter(entry => entry.trigger === 'entrance')), entries, whole }
}

/**
 * Entries started by one trigger. Without a `key` the event belongs to the whole card and starts
 * entries that follow the global trigger; with a layer `key` it starts that layer's own trigger.
 * Entrance and visibility entries ignore the key; visibility groups entries by their target.
 */
export const triggerEntries = (plan: PlaybackPlan, trigger: Trigger, key?: string): PlaybackEntry[] =>
  plan.entries.filter(entry => {
    if (entry.trigger !== trigger) return false

    if (trigger === 'entrance' || trigger === 'visibility') return true

    return key === undefined ? entry.scope === 'card' : entry.scope === 'layer' && entry.key === key
  })

/**
 * Entries for the replay button: everything plays once from the start, whatever its trigger, so
 * hover and click motion can be previewed. Only entrance entries keep looping.
 */
export const previewEntries = (plan: PlaybackPlan): PlaybackEntry[] =>
  plan.entries.map(entry => (entry.trigger === 'entrance' || !entry.loop ? entry : { ...entry, loop: false }))

export const readTrigger = (value: string | null | undefined, fallback: Trigger = 'entrance'): Trigger =>
  triggers.find(id => id === value) ?? fallback

/** Display names with a number for repeated components, such as `Button 2`. */
export const layerNames = (inserts: readonly string[], nameOf: (slug: string) => string): string[] => {
  const seen = new Map<string, number>()

  return inserts.map(slug => {
    const count = (seen.get(slug) ?? 0) + 1

    seen.set(slug, count)

    const name = nameOf(slug) || slug

    return count > 1 ? `${name} ${count}` : name
  })
}

const snap = (value: string | undefined, range: { max: number; min: number; step: number }): number | undefined => {
  if (value === undefined || value === '' || value.length > 6) return undefined

  const number = Number(value)

  if (!Number.isFinite(number)) return undefined

  const clamped = Math.max(range.min, Math.min(range.max, number))

  return range.min + Math.round((clamped - range.min) / range.step) * range.step
}

const list = (value: string | null): string[] =>
  value && value.length <= maxParamLength ? value.split(',').filter(Boolean) : []

export const readDuration = (value: string | null | undefined, fallback: number): number =>
  snap(value ?? undefined, durationRange) ?? fallback

export const readDelay = (value: string | null | undefined, fallback = 0): number =>
  snap(value ?? undefined, delayRange) ?? fallback

export const readEasing = (value: string | null | undefined, fallback: Easing = 'ease'): Easing =>
  easings.find(([id]) => id === value)?.[0] ?? fallback

const encodeLoop = (loop: boolean | undefined): string => {
  if (loop === undefined) return ''

  return loop ? '1' : '0'
}

/** The trigger is a sixth field, written only when set, so earlier links keep their exact form. */
const encodeMotion = (motion: LayerMotion): string => {
  const fields = [
    motion.animation ?? '',
    motion.duration ?? '',
    motion.delay ?? '',
    motion.easing ?? '',
    encodeLoop(motion.loop)
  ]

  if (motion.trigger) fields.push(motion.trigger)

  return fields.join(',')
}

const decodeMotion = (value: string): LayerMotion => {
  if (value.length > 64) return {}

  const [animation, duration, delay, easing, loop, trigger] = value.split(',', 6)
  const motion: LayerMotion = {}

  if (animation && animationIds.includes(animation)) motion.animation = animation

  const ms = snap(duration, durationRange)

  if (ms !== undefined) motion.duration = ms

  const wait = snap(delay, delayRange)

  if (wait !== undefined) motion.delay = wait

  if (easing && easingIds.includes(easing)) motion.easing = readEasing(easing)

  if (loop === '1' || loop === '0') motion.loop = loop === '1'

  if (trigger && triggerIds.includes(trigger)) motion.trigger = readTrigger(trigger)

  return motion
}

/**
 * Read layers from studio parameters. `add` holds a comma-separated slug list, so older links with
 * a single `add=switch` still open that component.
 */
export const readLayers = (params: URLSearchParams, isSlug: (slug: string) => boolean): LayerState => {
  const inserts = list(params.get('add')).filter(isSlug).slice(0, maxInserts)
  const keys = layerKeys({ inserts })
  const motion: Record<string, LayerMotion> = {}
  const effects: Record<string, LayerEffect[]> = {}

  for (const key of keys) {
    const encoded = params.get(`m.${key}`)

    if (encoded) {
      const value = decodeMotion(encoded)

      if (!isEmptyMotion(value)) motion[key] = value
    }

    const chosen = list(params.get(`fx.${key}`))
    const effectList = layerEffects.filter(effect => chosen.includes(effect))

    if (effectList.length) effects[key] = effectList
  }

  return clean({ effects, hidden: list(params.get('hide')), inserts, motion, order: list(params.get('order')) })
}

export const writeLayers = (state: LayerState, params: URLSearchParams): void => {
  if (state.inserts.length) params.set('add', state.inserts.join(','))

  if (state.order.join(',') !== builtinLayers.join(',')) params.set('order', state.order.join(','))

  if (state.hidden.length) params.set('hide', state.hidden.join(','))

  for (const key of state.order) {
    const motion = state.motion[key]

    if (motion) params.set(`m.${key}`, encodeMotion(motion))

    const effects = state.effects[key]

    if (effects?.length) params.set(`fx.${key}`, effects.join(','))
  }
}

export interface StudioHistory {
  canRedo: () => boolean
  canUndo: () => boolean
  /**
   * Store a snapshot. Repeated changes from the same `group`, such as dragging one slider, within
   * `mergeMs` replace the latest entry instead of adding one.
   */
  record: (snapshot: string, group?: string, now?: number) => boolean
  redo: () => string | undefined
  reset: (snapshot: string) => void
  undo: () => string | undefined
}

export const createHistory = (initial: string, limit = 100, mergeMs = 800): StudioHistory => {
  let entries = [initial]
  let index = 0
  let lastGroup: string | undefined
  let lastTime = Number.NEGATIVE_INFINITY

  return {
    canRedo: () => index < entries.length - 1,
    canUndo: () => index > 0,
    record: (snapshot, group, now = Date.now()) => {
      if (snapshot === entries[index]) return false

      const merge = group !== undefined && group === lastGroup && now - lastTime < mergeMs && index > 0

      entries = entries.slice(0, merge ? index : index + 1)
      entries.push(snapshot)

      if (entries.length > limit) entries = entries.slice(entries.length - limit)

      index = entries.length - 1
      lastGroup = group
      lastTime = now

      return true
    },
    redo: () => {
      if (index >= entries.length - 1) return

      index += 1
      lastGroup = undefined

      return entries[index]
    },
    reset: snapshot => {
      entries = [snapshot]
      index = 0
      lastGroup = undefined
    },
    undo: () => {
      if (index <= 0) return

      index -= 1
      lastGroup = undefined

      return entries[index]
    }
  }
}
