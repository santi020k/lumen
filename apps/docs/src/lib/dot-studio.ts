import {
  createLumenDotDrawingPath,
  lumenDotDrawingChangeEvent,
  lumenMotionChangeEventName,
  normalizeLumenDotTone
} from '@santi020k/lumen-core'

import {
  decodeScenes,
  encodeScenes,
  maxStudioScenes,
  readScene,
  type StudioScene,
  scenePng,
  sceneSnapshot,
  sceneTitle
} from './dot-studio-scenes.js'

const side = 36
const diamond = 'M18 1 35 18 18 35 1 18Z'

// Decode in image context. Scripts and links in the SVG never become part of the page.
const importMark = async (file: File): Promise<string> => {
  if (file.size > 262144 || !file.name.toLowerCase().endsWith('.svg')) throw new Error('Invalid file')

  const url = URL.createObjectURL(new Blob([file], { type: 'image/svg+xml' }))

  try {
    const image = new Image()

    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')

    canvas.width = side
    canvas.height = side

    const ctx = canvas.getContext('2d')

    if (!ctx) throw new Error('Missing canvas')
    const scale = (side - 2) / Math.max(image.naturalWidth, image.naturalHeight)
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale

    ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h)
    const pixels = ctx.getImageData(0, 0, side, side).data
    let value = ''

    for (let i = 0; i < side * side; i++) {
      if ((pixels[i * 4 + 3] ?? 0) > 70) value += (i % side).toString(side) + Math.floor(i / side).toString(side)
    }
    if (!value) throw new Error('Blank file')
    return value
  } finally {
    URL.revokeObjectURL(url)
  }
}

const textAttribute = (word: string) =>
  word.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

interface StudioState {
  mode: string
  pattern: string
  speed: number
  tone: string
  word: string
  cells: string
  target: string
}

export const studioCode = ({ mode, pattern, speed, tone, word, cells, target }: StudioState): string => {
  const elements = target === 'elements'
  const numeric = (n: number) => (elements ? `"${n}"` : `{${n}}`)
  let name = 'Spectrum'
  let props = `speed=${numeric(speed)}`

  if (mode === 'text') {
    name = 'Text'
    props = `text=${elements ? `"${textAttribute(word)}"` : `{${JSON.stringify(word)}}`} count=${numeric(1500)}`
  } else if (mode === 'svg' || mode === 'draw') {
    name = 'Morph'
    props = `label="Custom mark" ${elements ? 'view-box' : 'viewBox'}="0 0 36 36" count=${numeric(900)} path="${createLumenDotDrawingPath(cells) || diamond}"`
  } else if (pattern !== 'spectrum') {
    name = 'Field'
    props = `pattern="${pattern}" density="high" calm=${elements ? '"false"' : '{false}'} ${props}`
  }
  const attrs = `tone="${tone}" ${props}`
  const tag = `lumen-dot-${name.toLowerCase()}`

  return elements ? `<${tag} ${attrs}></${tag}>` : `<Dot${name} ${attrs} />`
}

export const initDotStudio = (): void => {
  const studio = document.querySelector<HTMLElement>('[data-dot-studio]')

  if (!studio) return
  const control = <T extends HTMLElement>(selector: string, kind: new () => T): T => {
    const node = studio.querySelector(selector)

    if (!(node instanceof kind)) throw new Error(`Missing studio control ${selector}`)
    return node
  }
  const find = (selector: string) => control(selector, HTMLElement)
  const input = (selector: string) => control(selector, HTMLInputElement)
  const button = (selector: string) => control(selector, HTMLButtonElement)
  const stage = find('[data-studio-stage]')
  const field = find('[data-slot="dot-field"]')
  const word = input('#studio-text')
  const slider = input('#studio-speed')
  const pad = find('[data-slot="dot-drawing"]')
  const file = input('#studio-file')
  const error = find('[data-studio-error]')
  const preview = button('[data-preview-drawing]')
  const output = find('#studio-code code')
  const share = find('#studio-link')
  const link = button('[data-export]')
  const read = (name: string) => input(`input[name="${name}"]:checked`).value
  const pick = (name: string, value: string | null) => {
    for (const option of studio.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) {
      if (option.value === value) option.checked = true
    }
  }
  let upload = ''
  let animate = false
  let request = 0
  let scenes: (StudioScene & { draft?: { drawing: string; upload: string } })[] = []
  let selected = 0
  const duration = input('#scene-duration')
  const add = button('[data-add-scene]')
  const play = button('[data-play-scenes]')
  const remove = button('[data-remove-scene]')
  const svg = button('[data-export-svg]')
  const social = button('[data-social]')
  const print = button('[data-print]')
  const sceneButtons = Array.from(studio.querySelectorAll<HTMLButtonElement>('[data-scene]'))
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const canMove = () => !reduced.matches && !stage.closest('[data-ui-motion="reduce"]')
  const events = new AbortController()
  let timer: number | undefined
  let entrance: Animation | undefined

  const stopPreview = button('[data-stop-preview]')
  const stop = () => {
    if (document.activeElement === stopPreview) play.focus({ preventScroll: true })
    window.clearTimeout(timer)
    timer = undefined
    stopPreview.hidden = true
    entrance?.cancel()
    find('[data-play-label]').textContent = canMove() ? 'Play' : 'Next'
    play.setAttribute('aria-pressed', 'false')
  }

  const renderSequence = (scene: StudioScene) => {
    scenes[selected] = { ...scene, draft: { drawing: pad.dataset.value ?? '', upload } }
    share.textContent = new URL(`/dots${encodeScenes(scenes)}`, location.origin).href
    const multiple = scenes.length > 1
    add.disabled = link.disabled || scenes.length >= maxStudioScenes
    svg.disabled = link.disabled
    print.disabled = link.disabled
    social.disabled = link.disabled
    const incomplete = scenes.some(item => (item.mode === 'draw' || item.mode === 'svg') && !item.cells)
    play.disabled = !multiple || incomplete
    button('[data-copy-target="#studio-link"]').disabled = incomplete
    const command = timer === undefined ? 'Play' : 'Stop'
    find('[data-play-label]').textContent = canMove() ? command : 'Next'
    find('[data-sequence-hint]').hidden = multiple
    find('.scene-strip').hidden = !multiple
    find('.scene-settings').hidden = !multiple
    find('[data-scene-count]').textContent = `${scenes.length} / ${maxStudioScenes}`
    find('output[for="scene-duration"]').textContent = `${(scene.duration / 1000).toFixed(1)}s`
    sceneButtons.forEach((node, index) => {
      const item = scenes[index]
      node.hidden = !item
      if (!item) return
      node.setAttribute('aria-pressed', String(selected === index))
      const title = node.querySelector('[data-scene-title]')
      if (title) title.textContent = sceneTitle(item)
    })
  }

  const refresh = () => {
    const mode = read('source')
    const pattern = read('pattern')
    const tone = normalizeLumenDotTone(read('tone'))
    const speed = slider.valueAsNumber
    const text = word.value.trim() || 'Lumen'
    const cells = mode === 'svg' ? upload : (pad.dataset.value ?? '')
    const showMark = mode === 'svg' || (mode === 'draw' && animate)
    let art = mode

    if (showMark) art = 'mark'
    if (mode === 'field' && pattern === 'spectrum') art = pattern

    for (const panel of studio.querySelectorAll<HTMLElement>('[data-art]')) panel.hidden = panel.dataset.art !== art
    for (const panel of studio.querySelectorAll<HTMLElement>('[data-options]'))
      panel.hidden = panel.dataset.options !== mode
    for (const node of stage.querySelectorAll<HTMLElement>('[data-tone]')) {
      if (node.dataset.tone !== tone) node.dataset.tone = tone
    }

    const path = studio.querySelector('.studio-art [data-slot="dot-morph-mark"] path')
    const mark = createLumenDotDrawingPath(cells) || diamond
    const label = find('[data-slot="dot-text-value"]')

    if (path && path.getAttribute('d') !== mark) path.setAttribute('d', mark)
    if (label.textContent !== text) label.textContent = text
    find('[data-art="text"]').style.setProperty('--word-size', `${Math.min(32, 86 / text.length)}cqi`)
    if (field.dataset.pattern !== pattern && pattern !== 'spectrum') field.dataset.pattern = pattern
    field.dataset.speed = String(speed)
    find('[data-slot="dot-spectrum"]').dataset.speed = String(speed)
    find('[data-studio-speed]').hidden = mode !== 'field'
    find('output').textContent = `${speed}×`
    find('[data-scene-name]').textContent = mode === 'field' ? pattern : mode
    const hints: Record<string, string> = {
      draw: '36 × 36 · draw or erase',
      mark: '36 × 36 · silhouette',
      text: '1,500 dots'
    }

    find('[data-studio-hint]').textContent = hints[art] ?? 'Live preview'
    preview.textContent = animate ? 'Keep drawing' : 'Animate drawing'
    preview.disabled = !cells
    link.disabled = (mode === 'draw' || mode === 'svg') && !cells
    const state = { mode, pattern, tone, speed, word: text, cells, target: read('target') }

    output.textContent = link.disabled ? 'Choose or draw a mark to generate code.' : studioCode(state)
    renderSequence(
      readScene(
        new URLSearchParams({
          mode,
          tone,
          pattern,
          speed: String(speed),
          word: text,
          cells,
          effect: read('effect'),
          duration: duration.value
        })
      )
    )
    button('[data-copy-target="#studio-code code"]').disabled = link.disabled
  }

  const activate = (index: number, transition = false) => {
    const scene = scenes[index]
    if (!scene) return
    selected = index
    request++
    pick('source', scene.mode)
    pick('tone', scene.tone)
    pick('pattern', scene.pattern)
    pick('effect', scene.effect)
    duration.value = String(scene.duration)
    slider.value = String(scene.speed)
    word.value = scene.word
    upload = scene.draft?.upload ?? (scene.mode === 'svg' ? scene.cells : '')
    pad.dataset.value = scene.draft?.drawing ?? (scene.mode === 'draw' ? scene.cells : '')
    animate = Boolean(pad.dataset.value)
    if (file.value) {
      file.value = ''
      file.dispatchEvent(new Event('change', { bubbles: true }))
    }
    error.hidden = true
    refresh()
    entrance?.cancel()
    if (transition && canMove()) {
      const panel = find('[data-art]:not([hidden])')
      const frames = {
        fade: [{ opacity: 0 }, { opacity: 1 }],
        wipe: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
        zoom: [
          { opacity: 0, transform: 'scale(.72)' },
          { opacity: 1, transform: 'scale(1)' }
        ]
      }
      entrance = panel.animate(frames[scene.effect], { duration: scene.duration, easing: 'cubic-bezier(.2,.7,.2,1)' })
    }
  }
  const restore = (hash: string) => {
    stop()
    scenes = decodeScenes(hash)
    activate(0)
  }
  const readHash = () => {
    if (location.hash.startsWith('#mode=')) restore(location.hash)
  }

  add.addEventListener('click', () => {
    stop()
    const current = scenes[selected]
    if (!current || scenes.length >= maxStudioScenes) return
    scenes.splice(selected + 1, 0, { ...current })
    activate(selected + 1)
    sceneButtons[selected]?.focus()
  })
  remove.addEventListener('click', () => {
    stop()
    if (scenes.length < 2) return
    scenes.splice(selected, 1)
    activate(Math.min(selected, scenes.length - 1))
    if (scenes.length === 1) add.focus()
    else sceneButtons[selected]?.focus()
  })
  sceneButtons.forEach((node, index) => {
    node.addEventListener('click', () => {
      stop()
      activate(index, true)
    })
  })
  const advance = (index: number) => {
    const scene = scenes[index]
    if (!scene || document.hidden || !canMove()) {
      stop()
      return
    }
    activate(index, true)
    find('[data-play-label]').textContent = 'Stop'
    timer = window.setTimeout(() => {
      advance(index + 1)
    }, 1600 + scene.duration)
  }
  stopPreview.addEventListener('click', () => {
    stop()
    play.focus()
  })
  play.addEventListener('click', () => {
    if (timer !== undefined) {
      stop()
      return
    }
    if (!canMove()) {
      activate((selected + 1) % scenes.length)
      return
    }
    play.setAttribute('aria-pressed', 'true')
    find('[data-play-label]').textContent = 'Stop'
    stopPreview.hidden = false
    const bounds = stage.getBoundingClientRect()
    if (bounds.top < 70 || bounds.bottom > window.innerHeight) {
      stage.scrollIntoView({ block: 'center', behavior: 'instant' })
      stopPreview.focus({ preventScroll: true })
    }
    advance(0)
  })
  const options = { signal: events.signal }
  document.addEventListener(lumenMotionChangeEventName, stop, options)
  reduced.addEventListener('change', stop, options)
  document.addEventListener('visibilitychange', stop, options)
  studio.addEventListener('input', event => {
    if (event.target === file || !(event.target instanceof HTMLInputElement)) return
    if (!event.target.closest('.studio-controls,.studio-code,.studio-timeline')) return
    stop()
    error.hidden = true
    refresh()
  })
  const loadMark = async (item: File, id: number) => {
    try {
      const value = await importMark(item)

      if (request !== id) return
      upload = value
      error.hidden = true
      refresh()
    } catch {
      if (request !== id) return
      error.textContent = 'Choose a visible SVG under 256 KB with a transparent background.'
      error.hidden = false
    }
  }

  file.addEventListener('change', () => {
    const item = file.files?.[0]

    if (item) {
      stop()
      upload = ''
      refresh()
      void loadMark(item, ++request)
    }
  })
  pad.addEventListener(lumenDotDrawingChangeEvent, () => {
    stop()
    refresh()
  })
  preview.addEventListener('click', () => {
    stop()
    animate = !animate
    refresh()
  })
  find('[data-clear]').addEventListener('click', () => {
    stop()
    pad.dataset.value = ''
    animate = false
    refresh()
    pad.focus()
  })
  find('[data-reset]').addEventListener('click', () => {
    if (location.hash.startsWith('#mode=')) history.replaceState(history.state, '', location.pathname + location.search)
    restore('')
  })
  const full = find('[data-fullscreen]')

  full.hidden = !document.fullscreenEnabled
  stage.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-label', document.fullscreenElement === stage ? 'Exit fullscreen' : 'Expand preview')
  })
  full.addEventListener('click', () => {
    const close = document.fullscreenElement === stage
    const action = close ? document.exitFullscreen() : stage.requestFullscreen()

    void action.catch(() => {
      error.textContent = 'Fullscreen is unavailable in this browser.'
      error.hidden = false
    })
  })
  const download = (blob: Blob | null, filename: string) => {
    if (!blob) {
      error.textContent = 'Unable to export this scene. Try a different format.'
      error.hidden = false
      return
    }
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1500)
  }
  const downloadPng = async (scene: StudioScene, card: boolean) => {
    const blob = await scenePng(scene, card).catch(() => null)
    download(blob, card ? 'lumen-social.png' : 'lumen-dots.png')
  }
  link.addEventListener('click', () => {
    const canvas = stage.querySelector<HTMLCanvasElement>('[data-art]:not([hidden]) canvas')
    // The runtime stops painting off screen. A phone can scroll the stage out of view
    // before the latest edit reaches its canvas, so export a settled frame there.
    const bounds = canvas?.getBoundingClientRect()
    if (!canvas?.width || !canvas.height || !bounds || bounds.bottom <= 0 || bounds.top >= innerHeight) {
      const scene = scenes[selected]
      if (scene) void downloadPng(scene, false)
      return
    }
    canvas.toBlob(blob => {
      download(blob, 'lumen-dots.png')
    })
  })
  svg.addEventListener('click', () => {
    const scene = scenes[selected]
    if (scene) download(new Blob([sceneSnapshot(scene)], { type: 'image/svg+xml' }), 'lumen-dots.svg')
  })
  social.addEventListener('click', () => {
    const scene = scenes[selected]
    if (scene) void downloadPng(scene, true)
  })
  window.addEventListener(
    'beforeprint',
    () => {
      stop()
      const scene = scenes[selected]
      const target = find('[data-print-scene]')
      target.replaceChildren()
      if (scene && !print.disabled) {
        target.hidden = false
        const parsed = new DOMParser().parseFromString(sceneSnapshot(scene), 'image/svg+xml')
        target.append(document.importNode(parsed.documentElement, true))
      }
    },
    options
  )
  window.addEventListener(
    'afterprint',
    () => {
      const target = find('[data-print-scene]')
      target.hidden = true
      target.replaceChildren()
    },
    options
  )
  print.addEventListener('click', () => {
    window.print()
  })
  const cycle = find('[data-cycle]')

  cycle.addEventListener('click', () => {
    cycle.textContent = cycle.textContent?.trim() === 'Change view' ? 'View changed' : 'Change view'
  })
  window.addEventListener('hashchange', readHash, options)
  document.addEventListener(
    'astro:before-swap',
    () => {
      stop()
      request++
      events.abort()
    },
    {
      once: true
    }
  )
  restore(location.hash)
}
