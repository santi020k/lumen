import { createLumenDotDrawingPath, lumenDotDrawingChangeEvent, normalizeLumenDotTone } from '@santi020k/lumen-core'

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
    link.disabled = mode === 'draw' && !cells
    const state = { mode, pattern, tone, speed, word: text, cells, target: read('target') }

    output.textContent = link.disabled ? 'Draw a mark to generate code.' : studioCode(state)
    const preset = new URL('/dots', location.origin)
    const params = new URLSearchParams({ mode, tone })

    if (mode === 'field') {
      params.set('pattern', pattern)
      params.set('speed', String(speed))
    } else if (mode === 'text') params.set('word', text)
    else if (cells) params.set('cells', cells)
    preset.hash = params.toString()
    share.textContent = preset.href
    button('[data-copy-target="#studio-code code"]').disabled = link.disabled
  }

  const restore = (hash: string) => {
    request++
    const params = new URLSearchParams(hash.slice(1, 4097))
    const cells = params.get('cells') ?? ''
    const value = /^[a-z0-9]+$/u.test(cells) && cells.length <= side * side * 2 && cells.length % 2 === 0 ? cells : ''

    for (const [name, fallback] of Object.entries({ source: 'field', tone: 'brand', pattern: 'spectrum' })) {
      pick(name, fallback)
      pick(name, params.get(name === 'source' ? 'mode' : name))
    }

    slider.value = params.get('speed') ?? '1'
    word.value = Array.from(params.get('word') || 'Lumen')
      .slice(0, 12)
      .join('')
    upload = read('source') === 'svg' ? value : ''
    pad.dataset.value = read('source') === 'draw' ? value : ''
    animate = Boolean(pad.dataset.value)
    if (file.value) {
      file.value = ''
      file.dispatchEvent(new Event('change', { bubbles: true }))
    }
    error.hidden = true
    refresh()
  }
  const readHash = () => {
    if (location.hash.startsWith('#mode=')) restore(location.hash)
  }

  studio.addEventListener('input', event => {
    if (event.target === file || !(event.target instanceof HTMLInputElement)) return
    if (!event.target.closest('.studio-controls,.studio-code')) return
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

    if (item) void loadMark(item, ++request)
  })
  pad.addEventListener(lumenDotDrawingChangeEvent, refresh)
  preview.addEventListener('click', () => {
    animate = !animate
    refresh()
  })
  find('[data-clear]').addEventListener('click', () => {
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
  link.addEventListener('click', () => {
    const canvas = stage.querySelector<HTMLCanvasElement>('[data-art]:not([hidden]) canvas')

    if (!canvas?.width || !canvas.height) {
      error.textContent = 'Wait for the preview to finish drawing, then try again.'
      error.hidden = false
      return
    }
    canvas.toBlob(blob => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const download = document.createElement('a')

      download.href = url
      download.download = 'lumen-dots.png'
      download.click()
      window.setTimeout(() => { URL.revokeObjectURL(url); }, 1500)
    })
  })
  const cycle = find('[data-cycle]')

  cycle.addEventListener('click', () => {
    cycle.textContent = cycle.textContent?.trim() === 'Change view' ? 'View changed' : 'Change view'
  })
  window.addEventListener('hashchange', readHash)
  document.addEventListener('astro:before-swap', () => { window.removeEventListener('hashchange', readHash); }, {
    once: true
  })
  restore(location.hash)
}
