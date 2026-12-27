import { animations, effects, layers, scenes } from './scene-options'
import { createCatalogPreview } from './studio-catalog-preview'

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
    current.set('add', add)
    current.set('tab', 'layers')
  }
  return current
}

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
  const inserted = get('[data-insert]')
  const catalog = createCatalogPreview(inserted)
  const search = input('#scene-search')
  const title = input('#scene-title')
  const speed = input('#scene-speed')
  const amount = input('#scene-intensity')
  const loop = input('#scene-loop')
  const stagger = input('#scene-stagger')
  const feedback = get('[data-feedback]')
  const inspector = get('[data-inspector]')
  const families = Array.from(root.querySelectorAll<HTMLElement>('[data-family]'))
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-catalog] [data-name]'))
  const params = load()
  let scene = scenes.find(item => item.id === params.get('scene')) ?? scenes[0]
  let family = families.find(item => item.dataset.family === (params.get('theme') ?? scene.theme))
  let animation: string = animations.find(([id]) => id === params.get('motion'))?.[0] ?? scene.animation
  let effect: string = effects.find(([id]) => id === params.get('effect'))?.[0] ?? scene.effect
  let light = (params.get('mode') ?? scene.mode) === 'light'
  let component = items.find(item => item.dataset.slug === params.get('add'))
  let complete = false
  let timer: number | undefined
  let playing: Animation[] = []
  let visible = true
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduced = () => preference.matches || Boolean(root.closest('[data-ui-motion="reduce"]'))
  const switches = ['Dots', 'Ribbons', 'Glass', 'loop', 'stagger']
  const layer = (key: string) => input(`[data-layer="${key}"]`)
  const toggle = (key: string) => input(`#scene-${key}`)
  const pressed = (selector: string, attribute: string, value: string) => {
    for (const button of root.querySelectorAll(selector))
      button.setAttribute('aria-pressed', String(button.getAttribute(attribute) === value))
  }
  const settings = () => {
    const result = new URLSearchParams({
      scene: scene.id,
      theme: family?.dataset.family ?? scene.theme,
      mode: light ? 'light' : 'dark',
      motion: animation,
      effect,
      title: title.value,
      ms: speed.value,
      intensity: amount.value,
      tab: inspector.dataset.value ?? 'layers'
    })
    result.set(
      'layers',
      layers
        .filter(([id]) => layer(id).checked)
        .map(([id]) => id)
        .join(',')
    )
    for (const key of switches) result.set(key, String(toggle(key).checked))
    if (component?.dataset.slug) result.set('add', component.dataset.slug)
    return result
  }
  const save = () => {
    try {
      sessionStorage.setItem(storageKey, settings().toString())
    } catch {
      // The current scene remains usable without storage.
    }
  }
  const stop = () => {
    window.clearTimeout(timer)
    for (const item of playing) item.cancel()
    playing = []
  }
  const play = () => {
    stop()
    if (reduced() || !visible || document.hidden) return
    const duration = speed.valueAsNumber
    const frames = motions[animation] ?? motions.rise
    if (!frames) return
    const targets = stagger.checked
      ? Array.from(assembly.children).filter(item => item.getClientRects().length)
      : [assembly]
    playing = targets.map((item, index) =>
      item.animate(frames, { duration, delay: index * 75, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.25,1)' })
    )
    if (loop.checked) timer = window.setTimeout(play, duration + targets.length * 75 + 900)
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
    catalog.theme(theme, preset, reduced())
    get('[data-mode-label]').textContent = light ? 'Light' : 'Dark'
    pressed('[data-family]', 'data-family', id)
  }
  const render = () => {
    feedback.textContent = ''
    stage.dataset.art = scene.id
    stage.dataset.glass = String(toggle('Glass').checked)
    plane.dataset.uiVisualEffect = effect
    plane.dataset.uiEffectAnimated = String(!reduced())
    plane.style.setProperty('--ui-effect-intensity', String(amount.valueAsNumber / 100))
    stage.style.setProperty('--strength', toggle('Ribbons').checked ? String(amount.valueAsNumber / 100) : '0')
    get('[data-dots]').hidden = !toggle('Dots').checked
    get('[data-duration]').textContent = `${speed.value} ms`
    get('[data-intensity]').textContent = `${amount.value}%`
    get('[data-reduced]').hidden = !reduced()
    get('[data-replay]').setAttribute('aria-disabled', String(reduced()))
    const heading = get('[data-title]')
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
    for (const [id] of layers) get(`[data-layer-view="${id}"]`).hidden = !layer(id).checked
    for (const mark of root.querySelectorAll<HTMLElement>('[data-mark]')) mark.hidden = mark.dataset.mark !== scene.id
    pressed('[data-scene]', 'data-scene', scene.id)
    pressed('[data-animation]', 'data-animation', animation)
    pressed('[data-effect]', 'data-effect', effect)
    inserted.hidden = !component
    get('[data-added]').hidden = !component
    get('[data-added-name]').textContent = component?.dataset.name ?? ''
    get('[data-guide]').setAttribute('href', `/docs/components/${component?.dataset.slug ?? 'card'}`)
    if (component) catalog.show(component.dataset.slug ?? '', component.dataset.name ?? 'Example')
    else catalog.clear()
    applyTheme()
    const summary = [
      family?.textContent?.trim(),
      animations.find(([id]) => id === animation)?.[1],
      effects.find(([id]) => id === effect)?.[1]
    ]
    get('[data-summary]').textContent = summary.join(' · ')
    save()
  }
  const choose = (next: typeof scene, reset = false) => {
    scene = next
    complete = false
    title.value = scene.title
    animation = scene.animation
    effect = scene.effect
    family = families.find(item => item.dataset.family === scene.theme)
    light = scene.mode === 'light'
    for (const [id] of layers) layer(id).checked = scene.layers.some(key => key === id)
    if (reset) {
      for (const key of switches) toggle(key).checked = key !== 'loop'
      speed.value = '700'
      amount.value = '90'
      component = undefined
      search.value = ''
      input('[data-layer-view="input"] input').value = ''
      get('[data-ui-rating]').querySelectorAll('button')[3]?.click()
      if (location.search) history.replaceState(history.state, '', location.pathname)
      root.querySelector<HTMLButtonElement>('[role="tab"][data-value="layers"]')?.click()
    }
  }
  title.value = params.get('title')?.slice(0, 45) ?? scene.title
  speed.value = params.get('ms') ?? '700'
  amount.value = params.get('intensity') ?? '90'
  const selected = params.get('layers')?.split(',')
  for (const [id] of layers) layer(id).checked = selected ? selected.includes(id) : scene.layers.some(key => key === id)
  for (const key of switches) if (params.has(key)) toggle(key).checked = params.get(key) === 'true'
  const tab = Array.from(inspector.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(
    item => item.dataset.value === params.get('tab')
  )
  if (tab) {
    if (inspector.dataset.uiBound === 'true') tab.click()
    else inspector.dataset.initialValue = tab.dataset.value
  }
  const onSearch = () => {
    const match = items.find(item => item.dataset.name?.toLowerCase() === search.value.trim().toLowerCase())
    if (match && match !== component) {
      component = match
      render()
      play()
    }
  }
  search.addEventListener('input', onSearch)
  search.addEventListener('change', onSearch)
  inspector.addEventListener('ui:tabs-change', save)
  inspector.addEventListener('input', event => {
    const field = event.target
    if (!(field instanceof HTMLInputElement) || field === search) return
    render()
    if (field.type === 'checkbox' || field === speed) play()
  })
  const share = async () => {
    const url = new URL('/playground', location.origin)
    url.search = settings().toString()
    try {
      await navigator.clipboard.writeText(url.href)
      feedback.textContent = 'Link copied'
    } catch {
      history.replaceState(history.state, '', url.href)
      feedback.textContent = 'Link in address bar'
    }
  }
  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null
    if (!button || inserted.contains(button)) return
    const data = button.dataset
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
      animation = pick(animations)?.[0] ?? scene.animation
      effect = pick(effects)?.[0] ?? scene.effect
      light = Math.random() > 0.5
      amount.value = String(40 + Math.round(Math.random() * 60))
    } else if (data.animation) animation = data.animation
    else if (data.effect) effect = data.effect
    else if (data.family) family = button
    else if ('mode' in data) light = !light
    else if ('remove' in data) {
      component = undefined
      search.value = ''
      search.focus()
    } else if (data.layerView === 'action') complete = !complete
    else return
    render()
    play()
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
    if (loop.checked) play()
  }
  const observer = new MutationObserver(sync)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-ui-motion'] })
  const visibility = new IntersectionObserver(entries => {
    visible = entries[0]?.isIntersecting ?? true
    if (!visible) stop()
    else if (loop.checked) play()
  })
  visibility.observe(stage)
  const onVisibility = () => {
    if (document.hidden) stop()
    else if (loop.checked) play()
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
      catalog.clear()
    },
    { once: true }
  )
  render()
  play()
}

export const startSceneStudio = () => {
  const root = document.querySelector<HTMLElement>('[data-scene-studio]')
  if (!root || root.dataset.ready) return
  start(root)
  root.dataset.ready = 'true'
}
