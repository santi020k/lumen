import {
  addInsert,
  builtinLayers,
  builtinSlugs,
  createHistory,
  createLayerState,
  type GlobalMotion,
  hasLayer,
  insertIndex,
  insertKey,
  isBuiltinLayer,
  type LayerMotion,
  type LayerState,
  layerEffects,
  layerNames,
  maxInserts,
  moveLayer,
  orderStyles,
  playbackPlan,
  readDelay,
  readDuration,
  readEasing,
  readLayers,
  removeInsert,
  renumberKey,
  resolveMotion,
  setInsertHidden,
  setLayerEffect,
  setLayerMotion,
  writeLayers
} from './scene-layers'
import { animations, effects, layers, scenes } from './scene-options'
import { type CatalogPreview, createCatalogPreview } from './studio-catalog-preview'

const storageKey = 'lumen:scene-studio:1'
const motions: Record<string, Keyframe[]> = {
  rise: [
    { opacity: 0, transform: 'translateY(38px)' },
    { opacity: 1, transform: 'translateY(0)' }
  ],
  spring: [
    { transform: 'scale(.55)', opacity: 0 },
    { transform: 'scale(1.08)', opacity: 1, offset: 0.62 },
    { transform: 'scale(.97)', offset: 0.84 },
    { transform: 'scale(1)' }
  ],
  spin: [
    { opacity: 0, transform: 'rotate(-18deg) scale(.65)' },
    { opacity: 1, transform: 'rotate(0) scale(1)' }
  ],
  zoom: [
    { opacity: 0, transform: 'scale(1.35)', filter: 'blur(10px)' },
    { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }
  ],
  flip: [
    { opacity: 0, transform: 'perspective(700px) rotateX(-75deg)' },
    { opacity: 1, transform: 'perspective(700px) rotateX(0)' }
  ],
  fade: [{ opacity: 0 }, { opacity: 1 }]
}

/** Merge a component link such as `?add=switch` into the saved scene without repeating it. */
const mergeAdd = (current: URLSearchParams, add: string) => {
  const list = (current.get('add') ?? '').split(',').filter(Boolean)
  for (const slug of add.split(',')) if (slug && !list.includes(slug) && list.length < maxInserts) list.push(slug)
  current.set('add', list.join(','))
}

const load = () => {
  const url = new URL(location.href)
  if (url.searchParams.has('scene')) return url.searchParams
  let current = new URLSearchParams()
  try {
    current = new URLSearchParams(sessionStorage.getItem(storageKey) ?? '')
  } catch {
    // Use defaults when storage is unavailable.
  }
  const add = url.searchParams.get('add')
  if (add) {
    mergeAdd(current, add)
    current.set('tab', 'layers')
  }
  return current
}

interface InsertView {
  host: HTMLElement
  preview: CatalogPreview
  slug: string
}

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLElement && target.isContentEditable) ||
  (target instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'button'].includes(target.type))

const start = (root: HTMLElement) => {
  const get = (selector: string) => {
    const result = root.querySelector<HTMLElement>(selector)
    if (!result) throw new Error(`Missing studio control ${selector}`)
    return result
  }
  const input = (selector: string) => {
    const field = get(selector)
    if (!(field instanceof HTMLInputElement)) throw new Error(`Missing input ${selector}`)
    return field
  }
  const stage = get('[data-stage]')
  const assembly = get('[data-assembly]')
  const plane = get('[data-effect-plane]')
  const insertHost = get('[data-insert]')
  const heading = get('[data-title]')
  const search = input('#scene-search')
  const title = input('#scene-title')
  const speed = input('#scene-speed')
  const delay = input('#scene-delay')
  const amount = input('#scene-intensity')
  const loop = input('#scene-loop')
  const stagger = input('#scene-stagger')
  const feedback = get('[data-feedback]')
  const inspector = get('[data-inspector]')
  const layerList = get('[data-layer-list]')
  const scope = get('[data-scope]')
  const undoButton = get('[data-undo]')
  const redoButton = get('[data-redo]')
  const template = root.querySelector('template[data-row-template]')
  if (!(template instanceof HTMLTemplateElement)) throw new Error('Missing studio control [data-row-template]')
  const families = Array.from(root.querySelectorAll<HTMLElement>('[data-family]'))
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-catalog] [data-name]'))
  const itemFor = (slug: string) => items.find(item => item.dataset.slug === slug)
  const params = load()
  const global: GlobalMotion = {
    animation: 'rise',
    delay: 0,
    duration: 700,
    easing: 'ease',
    loop: false,
    stagger: true
  }
  let scene: (typeof scenes)[number] = scenes[0]
  let family: HTMLElement | undefined
  let effect: string = scene.effect
  let light = false
  let state: LayerState = createLayerState()
  let selection: string | undefined
  let complete = false
  let timer: number | undefined
  let playing: Animation[] = []
  let visible = true
  let drag: { key: string; pointer: number; row: HTMLElement } | undefined
  let previews = new Map<string, InsertView>()
  const insertRows = new Map<string, HTMLElement>()
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduced = () => preference.matches || Boolean(root.closest('[data-ui-motion="reduce"]'))
  const globalSwitches = ['Dots', 'Ribbons', 'Glass']
  const layer = (key: string) => input(`[data-layer="${key}"]`)
  const toggle = (key: string) => input(`#scene-${key}`)
  const pressed = (selector: string, attribute: string, value: string) => {
    for (const button of root.querySelectorAll(selector))
      button.setAttribute('aria-pressed', String(button.getAttribute(attribute) === value))
  }
  const names = () => layerNames(state.inserts, slug => itemFor(slug)?.dataset.name ?? '')
  const nameOf = (key: string) => {
    if (isBuiltinLayer(key)) return layers.find(([id]) => id === key)?.[1] ?? key
    return names()[insertIndex(key)] ?? key
  }
  const slugOf = (key: string | undefined) => {
    if (!key) return
    if (isBuiltinLayer(key)) return builtinSlugs[key]
    return state.inserts[insertIndex(key)]
  }
  const isVisible = (key: string) => (isBuiltinLayer(key) ? layer(key).checked : !state.hidden.includes(key))
  const view = (key: string) =>
    isBuiltinLayer(key) ? assembly.querySelector<HTMLElement>(`[data-layer-view="${key}"]`) : previews.get(key)?.host
  const motion = () => (selection ? resolveMotion(global, state.motion[selection]) : global)
  const plan = () => playbackPlan(state, state.order.filter(isVisible), global)

  const settings = () => {
    const result = new URLSearchParams({
      scene: scene.id,
      theme: family?.dataset.family ?? scene.theme,
      mode: light ? 'light' : 'dark',
      motion: global.animation,
      effect,
      title: title.value,
      ms: String(global.duration),
      intensity: amount.value,
      tab: inspector.dataset.value ?? 'layers'
    })
    result.set('layers', builtinLayers.filter(id => layer(id).checked).join(','))
    for (const key of globalSwitches) result.set(key, String(toggle(key).checked))
    result.set('loop', String(global.loop))
    result.set('stagger', String(global.stagger))
    if (global.delay) result.set('delay', String(global.delay))
    if (global.easing !== 'ease') result.set('easing', global.easing)
    writeLayers(state, result)
    return result
  }
  /** History compares scenes without the open tab or the selection. */
  const snapshot = () => {
    const result = settings()
    result.delete('tab')
    return result.toString()
  }
  const save = () => {
    try {
      sessionStorage.setItem(storageKey, settings().toString())
    } catch {
      // The current scene remains usable without storage.
    }
  }
  const apply = (source: URLSearchParams) => {
    scene = scenes.find(item => item.id === source.get('scene')) ?? scenes[0]
    family = families.find(item => item.dataset.family === (source.get('theme') ?? scene.theme))
    global.animation = animations.find(([id]) => id === source.get('motion'))?.[0] ?? scene.animation
    global.duration = readDuration(source.get('ms'), 700)
    global.delay = readDelay(source.get('delay'))
    global.easing = readEasing(source.get('easing'))
    global.loop = source.get('loop') === 'true'
    global.stagger = source.has('stagger') ? source.get('stagger') === 'true' : true
    effect = effects.find(([id]) => id === source.get('effect'))?.[0] ?? scene.effect
    light = (source.get('mode') ?? scene.mode) === 'light'
    title.value = source.get('title')?.slice(0, 45) ?? scene.title
    amount.value = source.get('intensity') ?? '90'
    const shown = source.get('layers')?.split(',')
    for (const id of builtinLayers)
      layer(id).checked = shown ? shown.includes(id) : scene.layers.some(key => key === id)
    for (const key of globalSwitches) if (source.has(key)) toggle(key).checked = source.get(key) === 'true'
    state = readLayers(source, slug => Boolean(itemFor(slug)))
    if (selection && !hasLayer(state, selection)) selection = undefined
  }

  const stop = () => {
    window.clearTimeout(timer)
    for (const item of playing) item.cancel()
    playing = []
  }
  const targetFor = (key: string) => {
    if (key === 'card') return assembly
    if (key === 'title') return heading
    return view(key)
  }
  const play = () => {
    stop()
    if (reduced() || !visible || document.hidden) return
    const { cycle, entries } = plan()
    const run = (first: boolean) => {
      playing = playing.filter(item => item.playState !== 'finished')
      for (const entry of entries) {
        if (!first && !entry.loop) continue
        const target = targetFor(entry.key)
        if (!target?.getClientRects().length) continue
        const frames = motions[entry.animation] ?? motions.rise
        if (!frames) continue
        playing.push(
          target.animate(frames, {
            delay: entry.delay,
            duration: entry.duration,
            easing: entry.easing,
            fill: 'backwards'
          })
        )
      }
      if (cycle) timer = window.setTimeout(() => { run(false); }, cycle)
    }
    run(true)
  }
  const loops = () => plan().cycle > 0

  const select = (key: string | undefined) => {
    if (selection === key) return
    selection = key
    render()
  }
  const createInsert = (key: string, slug: string): InsertView => {
    const host = document.createElement('div')
    host.className = 'insert'
    host.dataset.layerView = key
    insertHost.append(host)
    const entry: InsertView = {
      host,
      slug,
      preview: createCatalogPreview(host, {
        onActivate: () => {
          const current = host.dataset.layerView
          if (current && previews.get(current) === entry) select(current)
        }
      })
    }
    return entry
  }
  /** Keep each frame alive while it stays in the scene; frames never move in the DOM. */
  const syncPreviews = () => {
    const unused = new Map(previews)
    const next = new Map<string, InsertView>()
    state.inserts.forEach((slug, index) => {
      const key = insertKey(index)
      const same = unused.get(key)
      let entry = same?.slug === slug ? same : undefined
      entry ??= Array.from(unused.values()).find(candidate => candidate.slug === slug)
      if (entry) {
        for (const [name, value] of unused) if (value === entry) unused.delete(name)
      } else entry = createInsert(key, slug)
      entry.host.dataset.layerView = key
      next.set(key, entry)
    })
    for (const entry of unused.values()) {
      entry.preview.clear()
      entry.host.remove()
    }
    previews = next
  }
  /** Move frames to their new keys after a removal so each example keeps its own state. */
  const renumberPreviews = (removed: number) => {
    const next = new Map<string, InsertView>()
    for (const [key, entry] of previews) {
      const renamed = renumberKey(key, removed)
      if (renamed) {
        entry.host.dataset.layerView = renamed
        next.set(renamed, entry)
      } else {
        entry.preview.clear()
        entry.host.remove()
      }
    }
    previews = next
  }

  const builtinRow = (key: string) => layerList.querySelector<HTMLElement>(`[data-layer-row="${key}"]`)
  const rowFor = (key: string) => (isBuiltinLayer(key) ? builtinRow(key) : insertRows.get(key))
  const createRow = () => {
    const row = document.importNode(template.content, true).firstElementChild
    if (!(row instanceof HTMLElement)) throw new Error('Empty studio row template')
    for (const element of row.querySelectorAll('[id]')) if (!element.id) element.removeAttribute('id')
    if (row.id === '') row.removeAttribute('id')
    return row
  }
  const syncRows = () => {
    const keys = state.inserts.map((_, index) => insertKey(index))
    for (const [key, row] of insertRows)
      if (!keys.includes(key)) {
        row.remove()
        insertRows.delete(key)
      }
    for (const key of keys) {
      let row = insertRows.get(key)
      if (!row) {
        row = createRow()
        insertRows.set(key, row)
        layerList.append(row)
      }
      const name = nameOf(key)
      row.dataset.layerRow = key
      const label = row.querySelector('[data-layer-name]')
      if (label) label.textContent = name
      const field = row.querySelector('input[data-layer]')
      if (field instanceof HTMLInputElement) {
        field.dataset.layer = key
        field.setAttribute('aria-label', `Show ${name}`)
        field.checked = !state.hidden.includes(key)
      }
      row.querySelector('[data-remove]')?.setAttribute('aria-label', `Remove ${name}`)
    }
    for (const key of state.order) {
      const row = rowFor(key)
      if (!row) continue
      const name = nameOf(key)
      const handle = row.querySelector<HTMLElement>('[data-handle]')
      if (handle) {
        handle.setAttribute('aria-label', `Move ${name}`)
        handle.title = 'Drag or use arrow keys to reorder'
        handle.style.touchAction = 'none'
      }
      row.toggleAttribute('data-selected', key === selection)
      row.querySelector('[data-select]')?.setAttribute('aria-pressed', String(key === selection))
    }
    arrangeRows()
  }
  /**
   * Put rows in layer order without moving the dragged or focused row, so pointer capture and
   * keyboard focus survive a reorder.
   */
  const arrangeRows = () => {
    const rows = state.order.map(rowFor).filter((row): row is HTMLElement => Boolean(row))
    const active = document.activeElement
    const pivot = Math.max(
      0,
      rows.findIndex(row => row === drag?.row),
      drag ? -1 : rows.findIndex(row => active instanceof Node && row.contains(active))
    )
    for (let index = pivot - 1; index >= 0; index -= 1) {
      const row = rows[index]
      const after = rows[index + 1]
      if (row && after && row.nextElementSibling !== after) after.before(row)
    }
    for (let index = pivot + 1; index < rows.length; index += 1) {
      const row = rows[index]
      const before = rows[index - 1]
      if (row && before && before.nextElementSibling !== row) before.after(row)
    }
  }
  const syncViews = () => {
    const orders = orderStyles(state.order)
    heading.style.order = String(orders.title)
    for (const key of state.order) {
      const element = view(key)
      if (!element) continue
      element.style.order = String(orders.layers[key] ?? 0)
      element.hidden = !isVisible(key)
      element.toggleAttribute('data-selected', key === selection)
      const chosen = state.effects[key] ?? []
      for (const name of layerEffects) element.toggleAttribute(`data-${name}`, chosen.includes(name))
    }
    insertHost.hidden = state.inserts.length === 0
  }
  const syncControls = () => {
    const current = motion()
    speed.value = String(current.duration)
    delay.value = String(current.delay)
    loop.checked = current.loop
    stagger.checked = global.stagger
    get('[data-duration]').textContent = `${current.duration} ms`
    get('[data-delay]').textContent = `${current.delay} ms`
    pressed('[data-animation]', 'data-animation', current.animation)
    pressed('[data-easing]', 'data-easing', current.easing)
    get('[data-stagger-row]').hidden = Boolean(selection)
    get('[data-global-effects]').hidden = Boolean(selection)
    get('[data-layer-effects]').hidden = !selection
    const chosen = selection ? (state.effects[selection] ?? []) : []
    for (const field of root.querySelectorAll<HTMLInputElement>('input[data-layer-effect]'))
      field.checked = chosen.some(name => name === field.dataset.layerEffect)
    scope.hidden = !selection
    get('[data-scope-name]').textContent = selection ? nameOf(selection) : ''
    undoButton.setAttribute('aria-disabled', String(!undoStack.canUndo()))
    redoButton.setAttribute('aria-disabled', String(!undoStack.canRedo()))
  }
  const applyTheme = () => {
    const id = family?.dataset.family ?? 'lumen'
    const mode = light ? 'light' : 'dark'
    const theme = `${id.startsWith('santi020k') ? id : 'lumen'}-${mode}`
    const preset = family?.dataset.preset ?? ''
    stage.dataset.theme = theme
    stage.dataset.lumenScheme = mode
    if (preset) stage.dataset.lumenPreset = preset
    else delete stage.dataset.lumenPreset
    for (const entry of previews.values()) entry.preview.theme(theme, preset, reduced())
    get('[data-mode-label]').textContent = light ? 'Light' : 'Dark'
    pressed('[data-family]', 'data-family', id)
  }
  const render = () => {
    feedback.textContent = ''
    stage.dataset.art = scene.id
    stage.dataset.glass = String(toggle('Glass').checked)
    stage.toggleAttribute('data-paused', reduced())
    plane.dataset.uiVisualEffect = effect
    plane.dataset.uiEffectAnimated = String(!reduced())
    plane.style.setProperty('--ui-effect-intensity', String(amount.valueAsNumber / 100))
    stage.style.setProperty('--strength', toggle('Ribbons').checked ? String(amount.valueAsNumber / 100) : '0')
    get('[data-dots]').hidden = !toggle('Dots').checked
    get('[data-intensity]').textContent = `${amount.value}%`
    get('[data-reduced]').hidden = !reduced()
    get('[data-replay]').setAttribute('aria-disabled', String(reduced()))
    heading.textContent = title.value || scene.title
    if (complete && scene.id === 'tide')
      heading.textContent = input('[data-layer-view="input"] input').value.trim() || 'No note yet'
    if (complete && scene.id === 'bloom')
      heading.textContent = `Rated ${get('[data-ui-rating]').dataset.value ?? '4'} of 5`
    get('[data-caption]').textContent = complete ? scene.done : scene.caption
    get('[data-action-label]').textContent = complete ? 'Start over' : scene.action
    const percent = complete ? '100' : '68'
    get('[data-meter]').textContent = `${percent}%`
    get('[role="progressbar"]').setAttribute('aria-valuenow', percent)
    get('[data-slot="progress-indicator"]').style.width = `${percent}%`
    for (const mark of root.querySelectorAll<HTMLElement>('[data-mark]')) mark.hidden = mark.dataset.mark !== scene.id
    pressed('[data-scene]', 'data-scene', scene.id)
    pressed('[data-effect]', 'data-effect', effect)
    syncPreviews()
    const labels = names()
    state.inserts.forEach((slug, index) => {
      previews.get(insertKey(index))?.preview.show(slug, labels[index] ?? slug)
    })
    syncRows()
    syncViews()
    syncControls()
    const guide = slugOf(selection) ?? state.inserts.at(-1) ?? 'card'
    get('[data-guide]').setAttribute('href', `/docs/components/${guide}`)
    applyTheme()
    const summary = [
      family?.textContent?.trim(),
      animations.find(([id]) => id === global.animation)?.[1],
      effects.find(([id]) => id === effect)?.[1]
    ]
    get('[data-summary]').textContent = summary.join(' · ')
    save()
  }

  const undoStack = createHistory('')
  const commit = (group?: string) => {
    undoStack.record(snapshot(), group)
    syncControls()
  }
  const restore = (value: string | undefined, message: string) => {
    if (value === undefined) return
    apply(new URLSearchParams(value))
    render()
    play()
    feedback.textContent = message
  }
  const editMotion = (patch: LayerMotion) => {
    if (selection) state = setLayerMotion(state, selection, patch)
    else Object.assign(global, patch)
  }
  const choose = (next: typeof scene, reset = false) => {
    scene = next
    complete = false
    title.value = scene.title
    global.animation = scene.animation
    effect = scene.effect
    family = families.find(item => item.dataset.family === scene.theme)
    light = scene.mode === 'light'
    for (const id of builtinLayers) layer(id).checked = scene.layers.some(key => key === id)
    if (reset) {
      for (const key of globalSwitches) toggle(key).checked = true
      Object.assign(global, { delay: 0, duration: 700, easing: 'ease', loop: false, stagger: true })
      amount.value = '90'
      state = createLayerState()
      search.value = ''
      input('[data-layer-view="input"] input').value = ''
      get('[data-ui-rating]').querySelectorAll('button')[3]?.click()
      selection = undefined
      if (location.search) window.history.replaceState(window.history.state, '', location.pathname)
      root.querySelector<HTMLButtonElement>('[role="tab"][data-value="layers"]')?.click()
    }
  }
  const announcePosition = (key: string) => {
    feedback.textContent = `${nameOf(key)}, position ${state.order.indexOf(key) + 1} of ${state.order.length}`
  }
  const removeLayer = (key: string) => {
    const index = insertIndex(key)
    if (index < 0) return
    const name = nameOf(key)
    state = removeInsert(state, key)
    renumberPreviews(index)
    if (selection) selection = renumberKey(selection, index)
    search.value = ''
    render()
    play()
    commit()
    feedback.textContent = `${name} removed`
    search.focus()
  }

  apply(params)
  const tab = Array.from(inspector.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(
    item => item.dataset.value === params.get('tab')
  )
  if (tab) {
    if (inspector.dataset.uiBound === 'true') tab.click()
    else inspector.dataset.initialValue = tab.dataset.value
  }

  const onSearch = () => {
    const value = search.value.trim().toLowerCase()
    if (!value) return
    const slug = items.find(item => item.dataset.name?.toLowerCase() === value)?.dataset.slug
    if (!slug) return
    search.value = ''
    search.blur()
    const result = addInsert(state, slug)
    if (!result) {
      feedback.textContent = `Up to ${maxInserts} components. Remove one to add another.`
      return
    }
    state = result.state
    render()
    play()
    commit()
    feedback.textContent = `${nameOf(result.key)} added`
  }
  // A name can be the prefix of another component. Commit only a pick or a finished name.
  search.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && !search.hasAttribute('aria-activedescendant')) onSearch()
  })
  search.addEventListener('change', onSearch)
  inspector.addEventListener('ui:tabs-change', save)
  inspector.addEventListener('input', event => {
    const field = event.target
    if (!(field instanceof HTMLInputElement) || field === search) return
    const key = field.dataset.layer
    const effectName = layerEffects.find(name => name === field.dataset.layerEffect)
    let replay = field.type === 'checkbox'
    if (field === speed) {
      editMotion({ duration: readDuration(speed.value, global.duration) })
      replay = true
    } else if (field === delay) {
      editMotion({ delay: readDelay(delay.value) })
      replay = true
    } else if (field === loop) editMotion({ loop: loop.checked })
    else if (field === stagger) global.stagger = stagger.checked
    else if (effectName) {
      if (selection) state = setLayerEffect(state, selection, effectName, field.checked)
      replay = false
    } else if (key && insertIndex(key) >= 0) state = setInsertHidden(state, key, !field.checked)
    render()
    if (replay) play()
    if (field.type === 'checkbox') commit()
    else commit(`${selection ?? 'scene'}:${field.id}`)
  })

  const share = async () => {
    const url = new URL('/playground', location.origin)
    url.search = settings().toString()
    try {
      await navigator.clipboard.writeText(url.href)
      feedback.textContent = 'Link copied'
    } catch {
      window.history.replaceState(window.history.state, '', url.href)
      feedback.textContent = 'Link in address bar'
    }
  }
  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    let picked = false
    const layerView = target.closest<HTMLElement>('[data-layer-view]')
    const viewKey = layerView && assembly.contains(layerView) ? layerView.dataset.layerView : undefined
    if (viewKey && hasLayer(state, viewKey) && viewKey !== selection) {
      selection = viewKey
      picked = true
    }
    const button = target.closest('button')
    if (!button || insertHost.contains(button) || button.getAttribute('aria-disabled') === 'true') {
      if (picked) render()
      return
    }
    const data = button.dataset
    const rowKey = button.closest<HTMLElement>('[data-layer-row]')?.dataset.layerRow
    if ('undo' in data) {
      restore(undoStack.undo(), 'Undone')
      return
    }
    if ('redo' in data) {
      restore(undoStack.redo(), 'Redone')
      return
    }
    if ('handle' in data) {
      if (picked) render()
      return
    }
    if ('select' in data && rowKey) {
      select(selection === rowKey ? undefined : rowKey)
      return
    }
    if ('clearSelection' in data) {
      select(undefined)
      inspector.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus()
      return
    }
    if ('remove' in data && rowKey) {
      removeLayer(rowKey)
      return
    }
    if ('shareScene' in data) {
      void share()
      return
    }
    if ('replay' in data) {
      if (reduced()) feedback.textContent = 'Motion paused'
      else play()
      return
    }
    if (data.scene) choose(scenes.find(item => item.id === data.scene) ?? scenes[0])
    else if ('resetScene' in data) choose(scenes[0], true)
    else if ('shuffleScene' in data) {
      const pick = <T>(options: readonly T[]) => options[Math.floor(Math.random() * options.length)]
      family = pick(families)
      global.animation = pick(animations)?.[0] ?? scene.animation
      effect = pick(effects)?.[0] ?? scene.effect
      light = Math.random() > 0.5
      amount.value = String(40 + Math.round(Math.random() * 60))
    } else if (data.animation) {
      const animation = animations.find(([id]) => id === data.animation)?.[0]
      if (animation) editMotion({ animation })
    } else if (data.easing) editMotion({ easing: readEasing(data.easing) })
    else if (data.effect) effect = data.effect
    else if (data.family) family = button
    else if ('mode' in data) light = !light
    else if (data.layerView === 'action') complete = !complete
    else {
      if (picked) render()
      return
    }
    render()
    play()
    commit()
  })

  const dropIndex = (key: string, y: number) => {
    let index = 0
    for (const other of state.order) {
      if (other === key) continue
      const bounds = rowFor(other)?.getBoundingClientRect()
      if (bounds && bounds.top + bounds.height / 2 < y) index += 1
    }
    return index
  }
  const endDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return
    const { key, row } = drag
    drag = undefined
    row.removeAttribute('data-dragging')
    if (row.hasPointerCapture(event.pointerId)) row.releasePointerCapture(event.pointerId)
    commit()
    announcePosition(key)
  }
  layerList.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return
    const handle = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-handle]') : null
    const row = handle?.closest<HTMLElement>('[data-layer-row]')
    const key = row?.dataset.layerRow
    if (!row || !key || !hasLayer(state, key)) return
    event.preventDefault()
    handle?.focus({ preventScroll: true })
    row.setPointerCapture(event.pointerId)
    drag = { key, pointer: event.pointerId, row }
    row.toggleAttribute('data-dragging', true)
  })
  layerList.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointer) return
    const index = dropIndex(drag.key, event.clientY)
    if (index === state.order.indexOf(drag.key)) return
    state = moveLayer(state, drag.key, index)
    syncRows()
    syncViews()
    save()
  })
  layerList.addEventListener('pointerup', endDrag)
  layerList.addEventListener('pointercancel', endDrag)
  layerList.addEventListener('lostpointercapture', endDrag)
  layerList.addEventListener('keydown', event => {
    const handle = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-handle]') : null
    const key = handle?.closest<HTMLElement>('[data-layer-row]')?.dataset.layerRow
    if (!key || !hasLayer(state, key)) return
    const from = state.order.indexOf(key)
    const last = state.order.length - 1
    const to = new Map([
      ['ArrowUp', from - 1],
      ['ArrowLeft', from - 1],
      ['ArrowDown', from + 1],
      ['ArrowRight', from + 1],
      ['Home', 0],
      ['End', last]
    ]).get(event.key)
    if (to === undefined) return
    event.preventDefault()
    const next = moveLayer(state, key, to)
    if (next !== state) {
      state = next
      render()
      commit(`move:${key}`)
    }
    handle?.focus()
    announcePosition(key)
  })
  root.addEventListener('keydown', event => {
    if (event.defaultPrevented || isTextField(event.target)) return
    const key = event.key.toLowerCase()
    if ((event.metaKey || event.ctrlKey) && (key === 'z' || key === 'y')) {
      event.preventDefault()
      if (key === 'y' || event.shiftKey) restore(undoStack.redo(), 'Redone')
      else restore(undoStack.undo(), 'Undone')
    } else if (key === 'escape' && selection) {
      const inList = event.target instanceof Element && event.target.closest('[role="listbox"]')
      if (!inList) select(undefined)
    }
  })

  stage.addEventListener('pointermove', event => {
    if (effect !== 'spotlight' || reduced()) return
    const bounds = stage.getBoundingClientRect()
    plane.style.setProperty('--ui-spotlight-x', `${event.clientX - bounds.left}px`)
    plane.style.setProperty('--ui-spotlight-y', `${event.clientY - bounds.top}px`)
  })
  const sync = () => {
    stop()
    render()
    if (loops()) play()
  }
  const observer = new MutationObserver(sync)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-ui-motion'] })
  const visibility = new IntersectionObserver(entries => {
    visible = entries[0]?.isIntersecting ?? true
    if (!visible) stop()
    else if (loops()) play()
  })
  visibility.observe(stage)
  const onVisibility = () => {
    if (document.hidden) stop()
    else if (loops()) play()
  }
  document.addEventListener('visibilitychange', onVisibility)
  preference.addEventListener('change', sync)
  document.addEventListener(
    'astro:before-swap',
    () => {
      stop()
      visibility.disconnect()
      observer.disconnect()
      preference.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', onVisibility)
      for (const entry of previews.values()) entry.preview.clear()
    },
    { once: true }
  )
  render()
  undoStack.reset(snapshot())
  syncControls()
  play()
}

export const startSceneStudio = () => {
  const root = document.querySelector<HTMLElement>('[data-scene-studio]')
  if (!root || root.dataset.ready) return
  start(root)
  root.dataset.ready = 'true'
}
