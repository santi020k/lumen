import {
  createLumenDotDrawingPath,
  lumenDotDrawingChangeEvent,
  lumenMotionChangeEventName
} from '@santi020k/lumen-core'
import {
  createDotRenderer,
  type DotComposition,
  type DotProject,
  type DotProperty,
  dotDensityLimit,
  dotFrameRanges,
  dotPlaybackPosition,
  dotProjectDuration,
  dotProperties,
  normalizeDotComposition,
  pictureCount
} from '@santi020k/lumen-core/dot-studio'
import { maxStudioScenes, modes, type StudioScene, sceneTitle } from './dot-studio-scenes.js'
import { createCatalogSvg, filterIconEntries, type IconEntry, parseIconEntries } from './icon-catalog.js'
import { studioCode, textAttribute } from './studio-code.js'
import {
  initialProject,
  maxProjectBytes,
  openStudioProject,
  readStudioFile,
  type StudioHost,
  type StudioState,
  saveStudioFile,
  studioLinks
} from './studio-document.js'
import { importMark, sampleAudio, samplePhoto, samplePicture } from './studio-input.js'
import { bindStudioLayers } from './studio-layers.js'
import {
  imagePalette,
  matchImagePalette,
  photoControls,
  photoControlText,
  readImagePalette
} from './studio-photo-controls.js'
import {
  photoImport,
  readImageStyle,
  readUploadIntent,
  storedImageStyle,
  withoutUploadIntent
} from './studio-photo-import.js'
import {
  initialScene,
  presetProject,
  presets,
  projectFor,
  type StudioLayer,
  type StudioProject,
  sceneFromArt,
  studioArt
} from './studio-presets.js'

export { studioCode } from './studio-code.js'

export const compositionCode = (project: DotProject, target: string, link: string) => {
  if (target === 'embed')
    return `<iframe title="Dot artwork" src="${textAttribute(link)}" width="100%" height="400" loading="lazy"></iframe>`
  const json = JSON.stringify(project)
  const name = project.scenes.length > 1 ? 'Sequence' : 'Scene'
  if (target === 'elements') {
    const tag = `lumen-dot-${name.toLowerCase()}`
    return `<${tag} config="${textAttribute(json)}"></${tag}>`
  }
  return `<Dot${name} config={${json.replaceAll('<', '\\u003c')}} />`
}

export const initDotStudio = () => {
  const studio = document.querySelector<HTMLElement>('[data-dot-studio]')
  if (!studio || studio.dataset.ready) return
  studio.dataset.ready = 'true'
  const root = studio
  const control = <T extends Element>(selector: string, ElementClass: new () => T): T => {
    const node = root.querySelector(selector)
    if (!(node instanceof ElementClass)) throw new Error(`Missing Studio control ${selector}`)
    return node
  }
  const find = (selector: string) => control(selector, HTMLElement)
  const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
  const field = (id: string) => {
    const node = find(`#${id}`)
    if (node instanceof HTMLInputElement || node instanceof HTMLSelectElement || node instanceof HTMLTextAreaElement)
      return node
    throw new Error(`Invalid Studio field ${id}`)
  }
  const button = (selector: string) => control(selector, HTMLButtonElement)
  const dialog = (selector: string) => control(`#studio-${selector}`, HTMLDialogElement)
  const stage = find('[data-studio-stage]')
  const pad = find('[data-slot=dot-drawing]')
  const signature = find('[data-slot=dot-signature]')
  const sequence = find('[data-slot=dot-sequence]')
  const audio = control('audio', HTMLAudioElement)
  const error = find('[data-studio-error]')
  const abort = new AbortController()
  const { signal } = abort
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const still = () => media.matches || Boolean(stage.closest('[data-ui-motion=reduce]'))
  const setting = (name: string) => control(`input[name="${name}"]:checked`, HTMLInputElement).value
  const pick = (name: string, value: string) => {
    for (const option of Array.from(root.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)))
      option.checked = option.value === value
  }
  const set = (id: string, value: string | number) => {
    const el = field(id)
    if (el.value !== String(value)) {
      el.value = String(value)
      if (el instanceof HTMLSelectElement) el.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }
  const status = (message = '') => {
    error.hidden = !message
    error.textContent = message
  }
  const click = (selector: string, action: () => void) => {
    button(selector).addEventListener('click', action, { signal })
  }
  const output = (id: string, text: string) => {
    find(`output[for="${id}"]`).textContent = text
  }
  let scenes: StudioScene[] = [initialScene()]
  const host: StudioHost = {}
  for (const option of ['studioUrl', 'embedUrl', 'initialScenes'] as const) {
    const value = root.dataset[option]
    if (value) host[option] = value
  }
  let layers: StudioLayer[] = []
  let activeLayer = -1
  let selected = 0
  let playing = 0
  let syncing = false
  let animate = false
  let request = 0
  let localUrl = ''
  let localLevels = ''
  let pending = ''
  let styleScene: StudioScene | undefined
  let iconList: IconEntry[] = []
  let visibleIcons: IconEntry[] = []
  const undo: StudioState[] = [],
    redo: StudioState[] = []
  const foreground = () => scenes[selected] ?? initialScene()
  const current = () => layers[activeLayer]?.scene ?? foreground()
  const setCurrent = (scene: StudioScene) => {
    const active = layers[activeLayer]
    if (active) active.scene = scene
    else {
      const playback = foreground().playback
      scenes[selected] = playback ? { ...scene, playback } : scene
    }
  }
  const progress = () => Number(field('position').value) / 1000
  const snapshot = (): StudioState => structuredClone({ selected, activeLayer, scenes, layers })
  const loadProject = (project: StudioProject, scene = 0, layer = -1) => {
    scenes = project.scenes
    layers = project.layers
    selected = scene
    activeLayer = layer
    animate = true
    pending = ''
    if (current().mode === 'icon') void fetchIcons()
  }
  const previous = (id = '') => {
    if (!id || pending !== id) {
      undo.push(snapshot())
      if (undo.length > 36) undo.shift()
    }
    pending = id
    redo.length = 0
  }
  const updateHistory = () => {
    button('[data-undo]').disabled = !undo.length
    button('[data-redo]').disabled = !redo.length
  }
  const restore = (value: StudioState) => {
    loadProject(value, value.selected, value.activeLayer)
    refresh()
    syncLayerDialog()
  }
  const travel = (back: boolean) => {
    const value = (back ? undo : redo).pop()
    if (!value) return
    ;(back ? redo : undo).push(snapshot())
    restore(value)
  }
  const showArt = (name: string) => {
    for (const node of all('[data-art]')) node.hidden = node.dataset.art !== name
  }
  const stop = () => {
    if (playing) cancelAnimationFrame(playing)
    playing = 0
    audio.pause()
    button('[data-stop-preview]').hidden = true
    find('[data-play-label]').textContent = still() ? 'Next' : 'Play'
  }
  const tab = () => {
    for (const node of all('[data-tab]')) node.hidden = node.dataset.tab !== setting('inspector')
    find('.inspector-scroll').scrollTop = 0
  }
  const paintThumb = (canvas: HTMLCanvasElement, project: DotProject, limit = 360) => {
    createDotRenderer(project, limit)(canvas, 0)
  }
  const keys = () => {
    const art = studioArt(current())
    const prop = dotProperties.find(name => name === field('key-property').value) ?? 'size'
    const slider = control('#key-value', HTMLInputElement)
    const [lo, hi] = dotFrameRanges[prop]
    const count = prop === 'density' ? pictureCount(art.pixels) : 0
    slider.min = String(count ? Math.min(lo, count) : lo)
    slider.max = String(prop === 'density' ? dotDensityLimit(art.pattern, art.pixels) : hi)
    const densityStep = count ? '1' : '10'
    slider.step = prop === 'density' ? densityStep : '.05'
    slider.value = String(art[prop])
    output('key-value', slider.value)
    const holder = find('[data-keys]')
    holder.replaceChildren()
    art.keyframes.forEach((key, index) => {
      const prototype = control('[data-key-template]', HTMLTemplateElement).content.querySelector('button')
      const entry = prototype?.cloneNode(true)
      if (!(entry instanceof HTMLButtonElement)) return
      entry.textContent = `${key.property} · ${Math.round(key.at * 100)}% · ${key.value} ×`
      entry.title = 'Remove keyframe'
      entry.addEventListener(
        'click',
        () => {
          previous()
          art.keyframes.splice(index, 1)
          current().design = art
          refresh()
        },
        { once: true }
      )
      holder.append(entry)
    })
  }
  const clock = (head: number, length: number) => {
    set('position', Math.round(head * 1000))
    output('position', `${(length * head).toFixed(2)}s`)
    find('[data-length]').textContent = `${length.toFixed(2)}s`
  }
  const configure = (element: HTMLElement, config: unknown) => {
    const value = JSON.stringify(config)
    if (element.dataset.config !== value) element.dataset.config = value
  }
  let activeProject: DotProject | undefined
  const preview = (project: DotProject, head: number) => {
    if (project !== activeProject || sequence.parentElement?.hidden) {
      activeProject = project
      showArt('sequence')
      configure(sequence, project)
    }
    sequence.dataset.position = String(head)
    clock(head, dotProjectDuration(project))
  }
  const updateCode = () => {
    const project = projectFor(scenes, layers)
    const urls = studioLinks(host, location.origin, { scenes, layers })
    find('#studio-link').textContent = urls.studio
    const target = setting('target')
    const scene = foreground()
    const example =
      scenes.length === 1 && (scene.mode === 'draw' || scene.mode === 'svg') && scene.cells && target !== 'embed'
        ? studioCode({ ...scene, target, config: JSON.stringify(project) })
        : ''
    find('#studio-code code').textContent = example || compositionCode(project, target, urls.embed)
  }
  const iconResults = () => {
    visibleIcons = filterIconEntries(iconList, field('studio-icon').value).slice(0, 16)
    Array.from(root.querySelectorAll<HTMLButtonElement>('[data-icon-choice]')).forEach((node, i) => {
      const icon = visibleIcons[i]
      node.hidden = !icon
      if (!icon) return
      node.setAttribute('aria-label', icon.name)
      node.title = icon.name
      node.replaceChildren(createCatalogSvg(icon.svg))
    })
    find('[data-icon-status]').textContent = visibleIcons.length ? 'Choose an icon.' : 'No matching icons.'
  }
  const fetchIcons = async () => {
    if (iconList.length) {
      iconResults()
      return
    }
    find('[data-icon-status]').textContent = 'Loading icons…'
    try {
      const url = root.dataset.catalog
      if (!url) throw new Error()
      const response = await fetch(url, { signal })
      if (!response.ok) throw new Error()
      iconList = parseIconEntries(await response.json())
      iconResults()
    } catch {
      find('[data-icon-status]').textContent = 'Unable to load icons.'
    }
  }
  const refresh = () => {
    syncing = true
    stop()
    status()
    request++
    const scene = current(),
      art = studioArt(scene),
      mode = scene.mode,
      project = projectFor(scenes, layers)
    const active = layers[activeLayer]
    // Use the foreground when inspecting a background layer so the preview
    // and export keep the same canvas color while the artist edits.
    const photo = Boolean(pictureCount(project.scenes[selected]?.pixels ?? ''))
    if (photo !== stage.hasAttribute('data-photo-stage')) {
      stage.toggleAttribute('data-photo-stage', photo)
      if (setting('background') !== 'transparent') pick('background', photo ? 'black' : 'midnight')
    }
    find('[data-layer-count]').textContent = String(1 + layers.length)
    find('[data-editing-layer]').hidden = !active
    find('[data-layer-name]').textContent = active?.name ?? ''
    find('[data-time-label]').textContent = active ? 'Layer cycle' : 'Scene length'
    pick('source', mode)
    pick('tone', scene.tone)
    pick('align', art.align)
    pick('effect', scene.effect)
    for (const section of all('[data-options]')) section.hidden = section.dataset.options !== mode
    const detail = mode === 'image' ? pictureCount(art.pixels) : 0
    find('[data-photo-grading]').hidden = !detail
    find('[data-photo-tip]').hidden = Boolean(detail)
    // Show the stored style when another image comes into view (scene, layer, undo or preset),
    // but keep a pending choice while the same scene is edited.
    if (scene !== styleScene) {
      styleScene = scene
      pick('import-style', storedImageStyle(art))
    }
    // Image › Detail mirrors Style › Density with the same picture-specific range.
    for (const id of ['art-density', 'image-density']) {
      const density = control(`#${id}`, HTMLInputElement)
      density.min = String(detail ? Math.min(detail, 80) : 80)
      density.max = String(dotDensityLimit(art.pattern, art.pixels))
      density.step = detail ? '1' : '10'
    }
    control('#art-scale', HTMLInputElement).step = detail ? '0.01' : '0.05'
    if (detail) {
      for (const item of photoControls) {
        const value = art[item.key] ?? item.initial
        set(`studio-${item.key}`, value)
        output(`studio-${item.key}`, photoControlText(item, value))
      }
      set('studio-palette', matchImagePalette(art))
      for (const key of ['density', 'glow'] as const) {
        set(`image-${key}`, art[key])
        output(`image-${key}`, String(art[key]))
      }
    }
    const colorInputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-color]'))
    colorInputs.forEach((input, index) => {
      input.value = art.colors[index] ?? art.colors.at(-1) ?? '#ffffff'
    })
    find('.ui-gradient-editor').style.setProperty(
      '--ui-gradient-preview',
      `linear-gradient(90deg,${art.colors.join(',')})`
    )
    const draw = mode === 'draw'
    find('[data-studio-speed]').hidden = draw
    const padVisible = draw && (!animate || !scene.cells)
    if (draw && pad.dataset.value !== scene.cells) pad.dataset.value = scene.cells
    const mark = mode === 'svg' || draw
    let slot = 'scene'
    if (mark) slot = 'mark'
    if (mode === 'text' || mode === 'signature') slot = mode
    const signing = mode === 'signature' && (!animate || !layers.length)
    button('[data-toggle-signature]').hidden = !layers.length
    button('[data-toggle-signature]').textContent = signing ? 'Preview layers' : 'Edit signature'
    if (active || (mode === 'signature' && !signing)) slot = 'scene'
    if (signing) slot = 'signature'
    if (padVisible) slot = 'draw'
    showArt(slot)
    const node = find(`[data-art="${slot}"] > [data-slot]`)
    if (!padVisible) configure(node, signing ? art : projectFor([foreground()], layers))
    if (mark)
      control('[data-slot=dot-morph] path', SVGPathElement).setAttribute(
        'd',
        createLumenDotDrawingPath(scene.cells) || 'M0 0'
      )
    if (mode === 'text') find('[data-slot=dot-text-value]').textContent = scene.word
    const incomplete = [...scenes, ...layers.filter(item => !item.hidden).map(item => item.scene)].some(
      item =>
        ((item.mode === 'svg' || item.mode === 'draw') && !item.cells) ||
        ((item.mode === 'icon' || item.mode === 'image') && !item.design?.pixels) ||
        (item.mode === 'audio' && !item.design?.levels.length)
    )
    const hint =
      ((mode === 'icon' || mode === 'image') && !art.pixels.length) ||
      (mode === 'audio' && !art.levels.length) ||
      (mark && !scene.cells)
    find('[data-studio-hint]').textContent = hint
      ? 'Choose a source'
      : `${new Intl.NumberFormat('en').format(art.density)} dots`
    find('[data-scene-name]').textContent = active?.name ?? sceneTitle(scene)
    button('[data-preview-drawing]').textContent = padVisible ? 'Animate drawing' : 'Keep drawing'
    button('[data-preview-drawing]').disabled = !scene.cells
    button('[data-copy-target="#studio-link"]').disabled = incomplete
    button('[data-open-export]').disabled = incomplete
    button('[data-add-scene]').disabled = incomplete || scenes.length === maxStudioScenes
    button('[data-play-scenes]').disabled = incomplete || (still() && scenes.length === 1)
    audio.hidden = mode !== 'audio' || !localUrl || localLevels !== JSON.stringify(art.levels)
    const multiple = scenes.length > 1 && !active
    for (const el of all('[data-multi]')) el.hidden = !multiple
    find('[data-transition-options]').hidden = !multiple || scene.effect !== 'morph'
    find('[data-scene-count]').textContent = `${scenes.length} / ${maxStudioScenes}`
    Array.from(root.querySelectorAll<HTMLButtonElement>('[data-scene]')).forEach((item, index) => {
      const entry = scenes[index]
      item.hidden = !entry
      if (!entry) return
      item.setAttribute('aria-pressed', String(index === selected))
      const label = item.querySelector('[data-scene-title]'),
        thumb = item.querySelector('canvas')
      if (label) label.textContent = sceneTitle(entry)
      if (thumb) {
        const fingerprint = JSON.stringify([entry, project.layers])
        if (thumb.dataset.artwork !== fingerprint) {
          paintThumb(thumb, projectFor([entry], layers))
          thumb.dataset.artwork = fingerprint
        }
      }
    })
    const values: Record<string, string | number> = {
      pattern: scene.pattern,
      text: scene.word,
      signature: scene.word,
      font: art.font,
      weight: art.weight,
      spacing: art.spacing,
      gesture: art.gesture,
      loop: project.playback,
      brush: art.shape,
      ease: art.ease,
      direction: art.direction,
      stagger: art.stagger,
      scatter: art.scatter,
      speed: art.speed
    }
    if (mode === 'shape') values.shape = art.pattern
    for (const [id, value] of Object.entries(values)) set(`studio-${id}`, value)
    for (const key of ['weight', 'spacing', 'stagger', 'scatter']) output(`studio-${key}`, field(`studio-${key}`).value)
    output('studio-speed', `${art.speed}×`)
    for (const key of dotProperties) {
      if (key === 'speed') continue
      set(`art-${key}`, art[key])
      output(`art-${key}`, String(art[key]))
    }
    set('scene-duration', scene.duration)
    output('scene-duration', `${scene.duration / 1000}s`)
    field('scene-time').setAttribute('max', String(Math.max(15, Math.ceil(art.seconds))))
    set('scene-time', art.seconds)
    output('scene-time', `${Number(art.seconds.toFixed(2))}s`)
    clock(
      scenes.slice(0, selected).reduce((sum, item) => sum + studioArt(item).seconds, 0) / dotProjectDuration(project),
      dotProjectDuration(project)
    )
    keys()
    updateHistory()
    updateCode()
    syncing = false
  }
  const play = (transition = false) => {
    if (playing) {
      refresh()
      return
    }
    if (stage.getBoundingClientRect().bottom < 100)
      stage.scrollIntoView({ block: 'center', behavior: still() ? 'instant' : 'smooth' })
    if (still()) {
      activeLayer = -1
      selected = (selected + 1) % scenes.length
      animate = true
      refresh()
      return
    }
    const project = projectFor(scenes, layers)
    if (transition && scenes.length > 1) {
      const before = project.scenes[(selected + scenes.length - 1) % scenes.length]
      const after = project.scenes[selected]
      if (before && after) {
        project.scenes = [
          { ...before, seconds: after.duration + 0.35 },
          { ...after, seconds: 0.75 }
        ]
        project.playback = 'once'
      }
    }
    const length = dotProjectDuration(project),
      start = performance.now()
    const step = (now: number) => {
      const seconds = (now - start) / 1000
      if (still() || (project.playback === 'once' && seconds >= length)) {
        stop()
        if (!transition) selected = scenes.length - 1
        animate = true
        refresh()
        return
      }
      preview(project, dotPlaybackPosition(seconds, length, project.playback))
      playing = requestAnimationFrame(step)
    }
    find('[data-play-label]').textContent = 'Stop'
    button('[data-stop-preview]').hidden = false
    playing = requestAnimationFrame(step)
  }
  const activate = (index: number) => {
    if (index < 0 || index >= scenes.length) return
    selected = index
    activeLayer = -1
    animate = true
    pending = ''
    refresh()
  }
  const changeMode = (mode: StudioScene['mode']) => {
    const before = current(),
      art = studioArt(before)
    const pattern = mode === 'field' ? before.pattern : mode
    const source = mode === 'shape' ? 'sphere' : pattern
    const design = normalizeDotComposition({
      ...art,
      pattern: source,
      pixels: '',
      levels: [],
      cells: '',
      text: 'Lumen'
    })
    setCurrent({ ...before, mode, design, cells: '', word: 'Lumen' })
    animate = false
    pick('inspector', 'source')
    tab()
    if (mode === 'icon') void fetchIcons()
  }
  const previewSource = (position: number) => {
    const project = projectFor([foreground()], layers)
    // Scrub one full cycle of the selected layer, keeping the other sources visible.
    const base = project.scenes[0]
    if (base && activeLayer >= 0) base.seconds = studioArt(current()).seconds
    preview(project, position)
  }
  const editLayer = (index: number) => {
    activeLayer = index
    pending = ''
    animate = true
    pick('inspector', 'source')
    tab()
    if (current().mode === 'icon') void fetchIcons()
    refresh()
    button('[data-layers]').focus({ preventScroll: true })
  }
  const syncLayerDialog = bindStudioLayers(
    root,
    {
      backgrounds: () => layers,
      active: () => activeLayer,
      foreground,
      record: () => {
        previous()
      },
      edit: editLayer,
      refresh: index => {
        activeLayer = index
        refresh()
      }
    },
    signal
  )
  click('[data-return-foreground]', () => {
    editLayer(-1)
  })
  click('[data-toggle-signature]', () => {
    animate = !animate
    refresh()
  })
  const update = (event: Event) => {
    const el = event.target
    if (
      syncing ||
      !(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)
    )
      return
    if (el instanceof HTMLSelectElement ? event.type !== 'change' : event.type !== 'input') return
    const { id, name, value } = el
    if (el.type === 'file' || el.closest('dialog')) return
    if (name === 'inspector') {
      tab()
      return
    }
    if (name === 'import-style') return
    if (name === 'target') {
      updateCode()
      return
    }
    if (name === 'brush') {
      pad.dataset.brush = value
      return
    }
    if (id === 'studio-icon') {
      iconResults()
      return
    }
    if (id === 'position') {
      stop()
      preview(projectFor(scenes, layers), progress())
      return
    }
    if (id === 'key-property') {
      keys()
      return
    }
    if (id === 'key-position' || id === 'key-value') {
      output(id, value + (id === 'key-position' ? '%' : ''))
      if (id === 'key-position') {
        stop()
        previewSource(Number(value) / 100)
      }
      return
    }
    if (!el.closest('.studio-panel')) return
    const scene = current(),
      art = studioArt(scene)
    if (name === 'source') {
      const mode = modes.find(item => item === value)
      if (!mode || mode === scene.mode) return
      previous()
      changeMode(mode)
      refresh()
      return
    }
    previous(el.type === 'range' || id === 'studio-text' || id === 'studio-signature' ? id : '')
    // Color edits should be visible even when starting from Original or Monochrome.
    if (
      (name === 'tone' || el.hasAttribute('data-color')) &&
      art.pattern === 'image' &&
      pictureCount(art.pixels) &&
      !art.tint
    )
      Object.assign(art, imagePalette(art, 'custom'))
    const property = dotProperties.find(item => item === el.dataset.property)
    if (property) art[property] = Number(value)
    else if (name === 'tone') {
      scene.tone = value === 'neutral' || value === 'accent' ? value : 'brand'
      art.colors = {
        neutral: ['#9aa2b4', '#d5dbe9', '#ffffff'],
        accent: ['#ff768e', '#ff9b60', '#ffec93'],
        brand: ['#9581ff', '#ff76cd', '#60efe4']
      }[scene.tone]
    } else if (name === 'effect') {
      scene.effect = normalizeDotComposition({ effect: value }).effect
      art.effect = scene.effect
    } else if (name === 'align') art.align = normalizeDotComposition({ align: value }).align
    else if (el.hasAttribute('data-color'))
      art.colors = Array.from(root.querySelectorAll<HTMLInputElement>('[data-color]')).map(item => item.value)
    else if (id === 'studio-palette') Object.assign(art, imagePalette(art, readImagePalette(value)))
    else if (id === 'studio-text' || id === 'studio-signature') {
      scene.word = value
      art.text = value
      if (id === 'studio-signature') art.pixels = ''
    } else if (id === 'studio-pattern') {
      const pattern = normalizeDotComposition({ pattern: value }).pattern
      if (pattern === 'knot' || pattern === 'orbit' || pattern === 'wave' || pattern === 'spectrum') {
        scene.pattern = pattern
        art.pattern = pattern
      }
    } else if (id === 'studio-loop') {
      const first = scenes[0]
      if (first) first.playback = value === 'once' || value === 'reverse' || value === 'ping-pong' ? value : 'loop'
    } else if (id === 'scene-time') art.seconds = Number(value)
    else if (id === 'scene-duration') {
      scene.duration = Number(value)
      art.duration = scene.duration / 1000
    } else if (id === 'studio-speed') {
      scene.speed = Number(value)
      art.speed = scene.speed
    } else {
      const key =
        new Map([
          ['studio-brush', 'shape'],
          ['studio-shape', 'pattern']
        ]).get(id) ?? id.slice(7)
      scene.design = normalizeDotComposition({ ...art, [key]: el.type === 'range' ? Number(value) : value })
      refresh()
      return
    }
    scene.design = art
    refresh()
  }
  root.addEventListener('input', update, { signal })
  root.addEventListener(
    'change',
    event => {
      update(event)
      if (!syncing) pending = ''
    },
    { signal }
  )
  root.addEventListener(
    'focusout',
    () => {
      pending = ''
    },
    { signal }
  )
  const readHash = () => {
    if (host.initialScenes && !location.hash.startsWith('#mode=') && root.dataset.initialized) return
    root.dataset.initialized = 'true'
    loadProject(openStudioProject(host, new URL(location.href)))
    undo.length = 0
    redo.length = 0
    refresh()
    syncLayerDialog()
  }
  const importSource = async (work: () => Promise<Partial<DotComposition>>, file?: File) => {
    const generation = ++request
    try {
      const result = await work()
      if (generation !== request || signal.aborted) return
      previous()
      const scene = current()
      if (result.cells) scene.cells = result.cells
      if (result.levels && file) {
        if (localUrl) URL.revokeObjectURL(localUrl)
        localLevels = JSON.stringify(result.levels)
        // The sampler has decoded these bytes. Never serve a user-supplied document type from our origin.
        const type = /^audio\/[a-z0-9.+-]+$/iu.test(file.type) ? file.type : 'application/octet-stream'
        localUrl = URL.createObjectURL(new Blob([file], { type }))
        audio.src = localUrl
      }
      scene.design = normalizeDotComposition({ ...studioArt(scene), ...result })
      animate = true
      refresh()
    } catch (reason) {
      if (generation === request) status(reason instanceof Error ? reason.message : 'Could not read this file.')
    }
  }
  const upload = (id: string, load: (file: File) => Promise<Partial<DotComposition>>) => {
    const file = control(`#studio-${id}`, HTMLInputElement)
    file.addEventListener(
      'change',
      () => {
        const item = file.files?.[0]
        if (item) void importSource(() => load(item), item)
        file.value = ''
      },
      { signal }
    )
  }
  upload('image', async file => {
    // The choice applies to this import only. Selecting it alone never edits the scene.
    const style = readImageStyle(setting('import-style'))
    const data = await samplePhoto(file, style)
    return photoImport(studioArt(current()), data, style)
  })
  upload('file', async file => ({ cells: await importMark(file) }))
  upload('audio', sampleAudio)
  audio.addEventListener(
    'timeupdate',
    () => {
      if (!audio.hidden && !still() && audio.duration) previewSource(audio.currentTime / audio.duration)
    },
    { signal }
  )
  for (const [i, node] of all('[data-icon-choice]').entries()) {
    node.addEventListener(
      'click',
      () => {
        const icon = visibleIcons[i]
        if (!icon) return
        const svg = createCatalogSvg(icon.svg)
        svg.setAttribute('width', '240')
        svg.setAttribute('height', '240')
        const file = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })
        void importSource(async () => ({ pixels: await samplePicture(file) }))
      },
      { signal }
    )
  }
  click('[data-clear-signature]', () => {
    previous()
    current().word = ''
    current().design = { ...studioArt(current()), pixels: '', text: '' }
    refresh()
  })
  signature.addEventListener(
    'ui:signature-change',
    () => {
      previous()
      current().design = normalizeDotComposition(JSON.parse(signature.dataset.config ?? '{}'))
      refresh()
    },
    { signal }
  )
  pad.addEventListener(
    lumenDotDrawingChangeEvent,
    () => {
      if (syncing || current().mode !== 'draw' || current().cells === pad.dataset.value) return
      previous()
      current().cells = pad.dataset.value ?? ''
      animate = false
      refresh()
    },
    { signal }
  )
  click('[data-clear]', () => {
    previous()
    current().cells = ''
    animate = false
    refresh()
  })
  click('[data-preview-drawing]', () => {
    animate = !animate
    refresh()
  })
  click('[data-undo]', () => {
    travel(true)
  })
  click('[data-redo]', () => {
    travel(false)
  })
  click('[data-reset]', () => {
    previous()
    loadProject(initialProject(host, new URL(location.href)))
    pick('inspector', 'source')
    tab()
    refresh()
  })
  click('[data-add-scene]', () => {
    if (scenes.length >= maxStudioScenes) return
    previous()
    scenes.splice(selected + 1, 0, structuredClone(foreground()))
    activate(selected + 1)
  })
  click('[data-remove-scene]', () => {
    if (scenes.length < 2) return
    previous()
    const playback = projectFor(scenes, layers).playback
    scenes.splice(selected, 1)
    if (scenes[0]) scenes[0].playback = playback
    activate(Math.min(selected, scenes.length - 1))
  })
  let moved = false
  for (const [i, item] of all('[data-scene]').entries()) {
    item.addEventListener(
      'click',
      () => {
        if (!moved) activate(i)
      },
      { signal }
    )
  }
  root.addEventListener(
    'ui:timeline-reorder',
    event => {
      if (!(event instanceof CustomEvent)) return
      const detail: unknown = event.detail
      if (
        !detail ||
        typeof detail !== 'object' ||
        !('from' in detail) ||
        !('to' in detail) ||
        typeof detail.from !== 'number' ||
        typeof detail.to !== 'number'
      )
        return
      const { from, to } = detail
      if (!scenes[from] || !scenes[to] || from === to) return
      previous()
      const playback = projectFor(scenes, layers).playback
      const item = scenes.splice(from, 1)[0]
      if (item) scenes.splice(to, 0, item)
      if (scenes[0]) scenes[0].playback = playback
      moved = true
      window.setTimeout(() => {
        moved = false
      }, 150)
      activate(to)
      button(`[data-scene="${to}"]`).focus()
    },
    { signal }
  )
  click('[data-play-scenes]', () => {
    play()
  })
  click('[data-test-transition]', () => {
    play(true)
  })
  click('[data-stop-preview]', refresh)
  click('[data-toggle-keys]', () => {
    const editor = find('.ui-keyframe-editor')
    editor.hidden = !editor.hidden
    button('[data-toggle-keys]').setAttribute('aria-expanded', String(!editor.hidden))
  })
  click('[data-key-add]', () => {
    const art = studioArt(current())
    const property: DotProperty = dotProperties.find(item => item === field('key-property').value) ?? 'size'
    const at = Number(field('key-position').value) / 100
    art.keyframes = art.keyframes.filter(key => key.at !== at || key.property !== property)
    if (art.keyframes.length >= 36) {
      status('Remove a keyframe before adding another.')
      return
    }
    previous()
    art.keyframes.push({ property, at, value: Number(field('key-value').value) })
    current().design = normalizeDotComposition(art)
    refresh()
  })
  click('[data-gallery]', () => {
    dialog('presets').showModal()
    Array.from(root.querySelectorAll<HTMLCanvasElement>('[data-preset] canvas')).forEach((canvas, index) => {
      const item = presets[index]
      if (item) {
        const project = presetProject(item)
        paintThumb(canvas, projectFor(project.scenes, project.layers), 880)
      }
    })
  })
  for (const [index, node] of all('[data-preset]').entries()) {
    node.addEventListener(
      'click',
      () => {
        const preset = presets[index]
        if (!preset) return
        previous()
        if (preset.sequence || preset.layers) loadProject(presetProject(preset))
        else setCurrent(sceneFromArt(preset.art))
        animate = true
        dialog('presets').close()
        pick('inspector', 'source')
        tab()
        refresh()
        if (preset.sequence && !still()) play()
      },
      { signal }
    )
  }
  click('[data-project]', () => {
    dialog('project').showModal()
  })
  click('[data-open-export]', () => {
    dialog('export').showModal()
  })
  for (const item of all('[data-close]')) {
    item.addEventListener(
      'click',
      () => {
        item.closest('dialog')?.close()
      },
      { signal }
    )
  }
  click('[data-save]', () => {
    const file = saveStudioFile({ scenes, layers, selected, activeLayer })
    const anchor = document.createElement('a')
    const url = URL.createObjectURL(new Blob([file], { type: 'application/json' }))
    anchor.href = url
    anchor.download = 'lumen.dots.json'
    anchor.click()
    setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 4000)
  })
  const open = control('#studio-open', HTMLInputElement)
  open.addEventListener(
    'change',
    () => {
      const file = open.files?.[0]
      open.value = ''
      if (!file) return
      const fail = () => {
        find('[data-project-status]').textContent = 'Choose a valid Dot Studio project.'
      }
      if (file.size > maxProjectBytes) {
        fail()
        return
      }
      file
        .text()
        .then(text => {
          if (signal.aborted) return false
          const project = readStudioFile(text)
          if (!project) {
            fail()
            return false
          }
          previous()
          restore(project)
          find('[data-project-status]').textContent = ''
          dialog('project').close()
          return true
        })
        .catch(fail)
    },
    { signal }
  )
  const handle = button('[data-handle]')
  let top = 0,
    size = 0
  const resize = (value: number) => {
    stage.style.setProperty('--preview-height', `${Math.max(208, Math.min(innerHeight * 0.73, value))}px`)
  }
  handle.addEventListener(
    'pointerdown',
    event => {
      handle.setPointerCapture(event.pointerId)
      top = event.clientY
      size = stage.offsetHeight
    },
    { signal }
  )
  handle.addEventListener(
    'pointermove',
    event => {
      if (handle.hasPointerCapture(event.pointerId)) resize(size + event.clientY - top)
    },
    { signal }
  )
  handle.addEventListener(
    'keydown',
    event => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        resize(stage.offsetHeight + (event.key === 'ArrowUp' ? -30 : 30))
      }
    },
    { signal }
  )
  const full = button('[data-fullscreen]')
  full.hidden = !document.fullscreenEnabled
  click('[data-fullscreen]', () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void stage.requestFullscreen()
  })
  document.addEventListener(
    'fullscreenchange',
    () => {
      full.setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Expand preview')
    },
    { signal }
  )
  document.addEventListener(
    'keydown',
    event => {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'z' ||
        (event.target instanceof Element && event.target.matches('textarea,input,[contenteditable]'))
      )
        return
      event.preventDefault()
      travel(!event.shiftKey)
    },
    { signal }
  )
  media.addEventListener('change', refresh, { signal })
  document.addEventListener(lumenMotionChangeEventName, refresh, { signal })
  window.addEventListener('hashchange', readHash, { signal })
  document.addEventListener(
    'astro:before-swap',
    () => {
      stop()
      request++
      abort.abort()
      if (localUrl) URL.revokeObjectURL(localUrl)
      delete root.dataset.initialized
      delete root.dataset.ready
    },
    { once: true }
  )
  const print = find('[data-print-scene]')
  window.addEventListener(
    'beforeprint',
    () => {
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 630
      createDotRenderer(projectFor([foreground()], layers))(canvas, 0)
      const svg = new DOMParser().parseFromString(
        '<svg viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg"><text opacity="0"></text><rect width="1200" height="630" fill="#0b0d1c"/><image width="1200" height="630"/></svg>',
        'image/svg+xml'
      )
      const text = svg.querySelector('text')
      if (text) text.textContent = sceneTitle(foreground())
      svg.querySelector('image')?.setAttribute('href', canvas.toDataURL())
      print.replaceChildren(document.importNode(svg.documentElement, true))
      print.hidden = false
    },
    { signal }
  )
  window.addEventListener(
    'afterprint',
    () => {
      print.hidden = true
      print.replaceChildren()
    },
    { signal }
  )
  click('[data-print]', () => {
    dialog('export').close()
    window.print()
  })
  const exportArt = async (format: string) => {
    const result = find('[data-export-status]')
    const project = projectFor(scenes, layers)
    result.textContent = `Preparing ${format}…`
    try {
      const { downloadArt } = await import('./studio-export.js')
      await downloadArt(project, selected, format, field('export-size').value, setting('background'), signal)
      result.textContent = 'Download ready.'
      root.dispatchEvent(new CustomEvent('dots:export-ready', { bubbles: true, detail: format }))
    } catch (reason) {
      result.textContent = reason instanceof Error ? reason.message : 'Unable to export.'
    }
  }
  for (const node of all('[data-format]'))
    node.addEventListener(
      'click',
      () => {
        void exportArt(node.dataset.format ?? 'PNG')
      },
      { signal }
    )
  click('[data-social]', () => {
    void exportArt('Social')
  })
  readHash()
  // `?upload=1` brings the image picker into view and focuses it once. It never opens the
  // system picker or a dialog; the preset's settings and layers stay as loaded.
  if (!host.initialScenes && readUploadIntent(new URL(location.href))) {
    history.replaceState(history.state, '', withoutUploadIntent(new URL(location.href)))
    if (current().mode === 'image') {
      pick('inspector', 'source')
      tab()
      const picker = control('#studio-image', HTMLInputElement)
      requestAnimationFrame(() => {
        ;(picker.closest('label') ?? picker).scrollIntoView({
          block: 'center',
          behavior: still() ? 'instant' : 'smooth'
        })
        picker.focus({ preventScroll: true })
      })
    }
  }
}
