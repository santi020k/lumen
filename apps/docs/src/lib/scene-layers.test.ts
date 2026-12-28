import { describe, expect, test as it } from 'vitest'
import {
  addInsert,
  builtinLayers,
  createHistory,
  createLayerState,
  type GlobalMotion,
  insertIndex,
  type LayerState,
  layerNames,
  maxInserts,
  moveLayer,
  orderStyles,
  playbackPlan,
  previewEntries,
  readLayers,
  readTrigger,
  removeInsert,
  resolveMotion,
  setInsertHidden,
  setLayerEffect,
  setLayerMotion,
  stepLayer,
  triggerEntries,
  writeLayers
} from './scene-layers.js'

const global: GlobalMotion = { animation: 'rise', delay: 0, duration: 700, easing: 'ease', loop: false, stagger: true }
const slugs = new Set(['switch', 'card', 'button'])
const isSlug = (slug: string) => slugs.has(slug)

const withInserts = (...list: string[]): LayerState => {
  let state = createLayerState()
  for (const slug of list) {
    const result = addInsert(state, slug)
    if (!result) throw new Error('insert failed')
    state = result.state
  }
  return state
}

const roundTrip = (state: LayerState) => {
  const params = new URLSearchParams()
  writeLayers(state, params)
  return readLayers(new URLSearchParams(params.toString()), isSlug)
}

describe('inserted layers', () => {
  it('go below the title in insertion order and allow duplicates', () => {
    const state = withInserts('switch', 'switch', 'card')
    expect(state.inserts).toEqual(['switch', 'switch', 'card'])
    expect(state.order).toEqual(['icon', 'badge', 'i0', 'i1', 'i2', 'progress', 'rating', 'input', 'action'])
  })

  it('stop at five', () => {
    const state = withInserts(...Array.from({ length: maxInserts }, () => 'card'))
    expect(addInsert(state, 'card')).toBeUndefined()
  })

  it('removal renumbers order, motion, effects and hidden keys', () => {
    let state = withInserts('switch', 'card', 'button')
    state = setLayerMotion(state, 'i2', { animation: 'spin' })
    state = setLayerEffect(state, 'i1', 'glow', true)
    state = setInsertHidden(state, 'i2', true)
    state = removeInsert(state, 'i0')
    expect(state.inserts).toEqual(['card', 'button'])
    expect(state.motion).toEqual({ i1: { animation: 'spin' } })
    expect(state.effects).toEqual({ i0: ['glow'] })
    expect(state.hidden).toEqual(['i1'])
    expect(state.order).toEqual(['icon', 'badge', 'i0', 'i1', 'progress', 'rating', 'input', 'action'])
  })

  it('key parsing rejects malformed and out-of-range keys', () => {
    expect(insertIndex('i0')).toBe(0)
    expect(insertIndex('i4')).toBe(4)
    for (const key of ['i5', 'i00', 'i', 'icon', 'x1', 'i-1', `i${'9'.repeat(10_000)}`])
      expect(insertIndex(key)).toBe(-1)
  })
})

describe('ordering', () => {
  it('moves any layer, including built-ins, and clamps the target', () => {
    const state = withInserts('card')
    expect(moveLayer(state, 'action', 0).order[0]).toBe('action')
    expect(moveLayer(state, 'icon', 99).order.at(-1)).toBe('icon')
    expect(stepLayer(state, 'icon', -1)).toBe(state)
    expect(stepLayer(state, 'i0', 1).order.slice(2, 4)).toEqual(['progress', 'i0'])
  })

  it('places the title after the first two layers', () => {
    expect(orderStyles(['action', 'icon', 'badge'])).toEqual({ layers: { action: 0, icon: 1, badge: 3 }, title: 2 })
  })
})

describe('motion and effects', () => {
  it('unset fields follow the global motion and empty overrides disappear', () => {
    let state = setLayerMotion(createLayerState(), 'badge', { delay: 300 })
    expect(state.motion.badge).toEqual({ delay: 300 })
    state = setLayerMotion(state, 'badge', { delay: undefined, loop: false })
    expect(state.motion.badge).toStrictEqual({ loop: false })
    state = setLayerMotion(state, 'badge', { loop: undefined })
    expect(state.motion).toEqual({})
  })

  it('effects keep a stable order', () => {
    let state = setLayerEffect(createLayerState(), 'icon', 'lift', true)
    state = setLayerEffect(state, 'icon', 'glass', true)
    expect(state.effects.icon).toEqual(['glass', 'lift'])
    state = setLayerEffect(setLayerEffect(state, 'icon', 'glass', false), 'icon', 'lift', false)
    expect(state.effects).toEqual({})
  })

  it('the plan staggers visible layers with the title in third place', () => {
    const plan = playbackPlan(createLayerState(), ['icon', 'badge', 'progress', 'action'], global)
    expect(plan.whole).toBe(false)
    expect(plan.entries.map(entry => [entry.key, entry.delay])).toEqual([
      ['icon', 0],
      ['badge', 75],
      ['title', 150],
      ['progress', 225],
      ['action', 300]
    ])
    expect(plan.cycle).toBe(0)
  })

  it('hiding the badge keeps the heading before progress', () => {
    const plan = playbackPlan(createLayerState(), ['icon', 'progress'], global)
    expect(plan.entries.map(entry => entry.key)).toEqual(['icon', 'title', 'progress'])
  })

  it('without stagger or overrides the card animates as one piece', () => {
    const plan = playbackPlan(createLayerState(), [...builtinLayers], { ...global, stagger: false, loop: true })
    expect(plan.whole).toBe(true)
    expect(plan.entries).toHaveLength(1)
    expect(plan.cycle).toBe(700 + 900)
  })

  it('a looping layer sets the cycle from the latest entry', () => {
    const state = setLayerMotion(createLayerState(), 'action', { loop: true, delay: 500, easing: 'linear' })
    const plan = playbackPlan(state, ['icon', 'action'], { ...global, stagger: false })
    const action = plan.entries.find(entry => entry.key === 'action')
    expect(action).toMatchObject({ delay: 500, easing: 'linear', loop: true })
    expect(plan.cycle).toBe(500 + 700 + 900)
  })
})

describe('triggers', () => {
  it('default to entrance for every entry', () => {
    expect(resolveMotion(global).trigger).toBe('entrance')
    const plan = playbackPlan(createLayerState(), ['icon', 'action'], global)
    expect(plan.entries.every(entry => entry.trigger === 'entrance' && entry.scope === 'card')).toBe(true)
    expect(triggerEntries(plan, 'entrance')).toHaveLength(plan.entries.length)
    expect(triggerEntries(plan, 'hover')).toEqual([])
  })

  it('a global trigger moves the whole card, keeps its stagger and leaves nothing for entrance', () => {
    const plan = playbackPlan(createLayerState(), ['icon', 'badge'], { ...global, trigger: 'hover', loop: true })
    expect(triggerEntries(plan, 'entrance')).toEqual([])
    expect(triggerEntries(plan, 'hover').map(entry => [entry.key, entry.delay])).toEqual([
      ['icon', 0],
      ['badge', 75],
      ['title', 150]
    ])
    expect(triggerEntries(plan, 'hover', 'icon')).toEqual([])
    expect(plan.cycle).toBe(0)
  })

  it('a layer trigger responds to that layer alone and skips the stagger offset', () => {
    const state = setLayerMotion(createLayerState(), 'badge', { trigger: 'click', delay: 100 })
    const plan = playbackPlan(state, ['icon', 'badge', 'progress'], global)
    expect(triggerEntries(plan, 'click')).toEqual([])
    expect(triggerEntries(plan, 'click', 'icon')).toEqual([])
    expect(triggerEntries(plan, 'click', 'badge')).toEqual([
      expect.objectContaining({ key: 'badge', delay: 100, scope: 'layer', trigger: 'click' })
    ])
    expect(triggerEntries(plan, 'entrance').map(entry => [entry.key, entry.delay])).toEqual([
      ['icon', 0],
      ['title', 150],
      ['progress', 225]
    ])
  })

  it('a layer set back to entrance keeps its place in the stagger', () => {
    const state = setLayerMotion(createLayerState(), 'badge', { trigger: 'entrance' })
    const plan = playbackPlan(state, ['icon', 'badge'], { ...global, trigger: 'visibility' })
    expect(triggerEntries(plan, 'entrance')).toEqual([
      expect.objectContaining({ key: 'badge', delay: 75, scope: 'layer' })
    ])
    expect(triggerEntries(plan, 'visibility').map(entry => entry.key)).toEqual(['icon', 'title'])
  })

  it('the cycle counts only looping entrance entries', () => {
    let state = setLayerMotion(createLayerState(), 'action', { trigger: 'hover', loop: true, duration: 1800 })
    expect(playbackPlan(state, ['icon', 'action'], global).cycle).toBe(0)
    state = setLayerMotion(state, 'icon', { loop: true })
    // The title, third in the stagger at 75 ms, ends last among entrance entries.
    expect(playbackPlan(state, ['icon', 'action'], global).cycle).toBe(75 + 700 + 900)
  })

  it('replay previews every entry once and keeps entrance loops', () => {
    let state = setLayerMotion(createLayerState(), 'action', { trigger: 'hover', loop: true })
    state = setLayerMotion(state, 'icon', { loop: true })
    const entries = previewEntries(playbackPlan(state, ['icon', 'action'], global))
    expect(entries.map(entry => [entry.key, entry.loop])).toEqual([
      ['icon', true],
      ['title', false],
      ['action', false]
    ])
  })

  it('reading falls back to entrance for unknown values', () => {
    expect(readTrigger('click')).toBe('click')
    for (const value of [null, undefined, '', 'Hover', 'scroll', 'x'.repeat(10_000)])
      expect(readTrigger(value)).toBe('entrance')
  })
})

describe('parameters', () => {
  it('round-trip layer triggers and keep earlier links in their exact form', () => {
    let state = withInserts('switch')
    state = setLayerMotion(state, 'i0', { trigger: 'visibility' })
    state = setLayerMotion(state, 'badge', { animation: 'spin', loop: true, trigger: 'hover' })
    state = setLayerMotion(state, 'icon', { animation: 'zoom' })
    const params = new URLSearchParams()
    writeLayers(state, params)
    expect(params.get('m.i0')).toBe(',,,,,visibility')
    expect(params.get('m.badge')).toBe('spin,,,,1,hover')
    expect(params.get('m.icon')).toBe('zoom,,,,')
    expect(roundTrip(state)).toEqual(state)
  })

  it('unknown triggers in links are dropped', () => {
    const params = new URLSearchParams({ 'm.icon': 'spin,,,,,wiggle', 'm.badge': ',,,,,click,extra' })
    const state = readLayers(params, isSlug)
    expect(state.motion).toEqual({ icon: { animation: 'spin' }, badge: { trigger: 'click' } })
  })

  it('round-trip every layer setting', () => {
    let state = withInserts('switch', 'switch')
    state = moveLayer(state, 'action', 0)
    state = setLayerMotion(state, 'i1', {
      animation: 'zoom',
      duration: 1200,
      delay: 150,
      easing: 'ease-out',
      loop: false
    })
    state = setLayerEffect(state, 'badge', 'shadow', true)
    state = setInsertHidden(state, 'i0', true)
    expect(roundTrip(state)).toEqual(state)
  })

  it('the default state writes nothing', () => {
    const params = new URLSearchParams()
    writeLayers(createLayerState(), params)
    expect(params.toString()).toBe('')
  })

  it('older single-component links still open the component', () => {
    const state = readLayers(new URLSearchParams('add=switch'), isSlug)
    expect(state.inserts).toEqual(['switch'])
    expect(state.order.indexOf('i0')).toBe(2)
  })

  it('untrusted values are filtered, clamped and completed', () => {
    const params = new URLSearchParams({
      add: 'switch,../../x,card,card,card,card,card',
      order: 'action,action,i9,bogus,i0',
      hide: 'icon,i0,i0',
      'm.icon': 'bogus,99999,-5,wobble,2',
      'fx.badge': 'glass,sparkle'
    })
    const state = readLayers(params, isSlug)
    expect(state.inserts).toEqual(['switch', 'card', 'card', 'card', 'card'])
    expect(state.order).toEqual([...builtinLayers, 'i0', 'i1', 'i2', 'i3', 'i4'])
    expect(state.hidden).toEqual(['i0'])
    expect(state.motion).toEqual({ icon: { duration: 1800, delay: 0 } })
    expect(state.effects).toEqual({ badge: ['glass'] })
  })

  it('oversized lists are ignored without scanning them', () => {
    const state = readLayers(new URLSearchParams({ add: ','.repeat(100_000), order: 'a,'.repeat(50_000) }), isSlug)
    expect(state).toEqual(createLayerState())
  })

  it('repeated components get numbered names', () => {
    expect(layerNames(['button', 'card', 'button'], slug => slug.charAt(0).toUpperCase() + slug.slice(1))).toEqual([
      'Button',
      'Card',
      'Button 2'
    ])
  })
})

describe('history', () => {
  it('undo and redo walk snapshots and new edits drop the redo branch', () => {
    const history = createHistory('a')
    history.record('b', undefined, 0)
    history.record('c', undefined, 10)
    expect(history.undo()).toBe('b')
    expect(history.canRedo()).toBe(true)
    history.record('d', undefined, 20)
    expect(history.canRedo()).toBe(false)
    expect(history.undo()).toBe('b')
    expect(history.undo()).toBe('a')
    expect(history.undo()).toBeUndefined()
    expect(history.redo()).toBe('b')
  })

  it('changes from one control merge while they stay close together', () => {
    const history = createHistory('0')
    history.record('1', 'speed', 0)
    history.record('2', 'speed', 300)
    history.record('3', 'speed', 2000)
    expect(history.undo()).toBe('2')
    expect(history.undo()).toBe('0')
  })

  it('identical snapshots are ignored and the limit drops the oldest', () => {
    const history = createHistory('0', 3)
    expect(history.record('0')).toBe(false)
    for (const value of ['1', '2', '3']) history.record(value)
    expect(history.undo()).toBe('2')
    expect(history.undo()).toBe('1')
    expect(history.canUndo()).toBe(false)
  })
})
