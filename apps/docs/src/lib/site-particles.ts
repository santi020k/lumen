import { componentOutline } from './component-outline.js'
import { showDeferredDots } from './deferred-dots.js'

const paused = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.uiMotion === 'reduce'
const profile = (name: string) => {
  const profiles: Record<string, [string, number, number, string]> = {
    paper: ['circle', 500, 0.55, '#875d46'],
    mono: ['square', 630, 0.7, '#7b8597'],
    luminous: ['ring', 840, 1.2, '#399de6'],
    voltage: ['diamond', 1050, 1.6, '#ff8a33'],
    signal: ['cross', 580, 1.3, '#ff644e'],
    classic: ['circle', 750, 0.8, '#7093d9'],
    studio: ['square', 820, 1.05, '#818cf8'],
    aura: ['star', 700, 0.85, '#fa79c7'],
    dots: ['circle', 1100, 1.1, '#ff744a'],
    santi020k: ['diamond', 860, 1.18, '#ae7bff'],
    'santi020k-mono': ['square', 700, 0.8, '#ad9bff'],
    glass: ['ring', 900, 0.9, '#4ecddb']
  }
  const fallback: [string, number, number, string] = ['circle', 900, 1, '#a379ff']
  const [shape, density, speed, tint] = profiles[name] ?? fallback
  const dark = document.documentElement.dataset.theme?.includes('dark')
  return { shape, density, speed, colors: [dark ? '#91caff' : '#4946b4', tint, dark ? '#54dfcf' : '#057882'] }
}

const modeFor = (pattern: string) => (pattern === 'text' ? 'text' : 'shape')
const restyle = () => {
  const html = document.documentElement
  const theme = html.dataset.lumenPreset ?? html.dataset.theme?.replace(/-(light|dark)$/u, '') ?? 'default'
  const look = profile(theme)
  for (const node of document.querySelectorAll<HTMLElement>('[data-site-art]')) {
    const patterns = (node.dataset.siteArt ?? 'text').split(',')
    const scenes = patterns.map(pattern => ({
      ...look,
      pattern,
      text: 'Lumen',
      seconds: pattern === 'text' ? 5 : 2.8,
      duration: 1.1,
      gesture: pattern === 'text' ? 'magnet' : 'swirl',
      ...(node.hasAttribute('data-small-art') ? { density: 320, size: 3.7, turbulence: 0.28 } : {}),
      ...(node.hasAttribute('data-play-art') ? { gesture: 'explode', opacity: 0.62 } : {})
    }))
    const config = JSON.stringify({ scenes })
    if (node.dataset.config !== config) node.dataset.config = config
    const link = node.closest('[data-remix-source]')?.querySelector<HTMLAnchorElement>('[data-remix-art]')
    if (link) {
      const options = scenes.map(
        scene =>
          new URLSearchParams({
            mode: ['wave', 'spectrum', 'knot', 'orbit'].includes(scene.pattern) ? 'field' : modeFor(scene.pattern),
            pattern: scene.pattern,
            design: JSON.stringify(scene),
            speed: String(scene.speed),
            effect: 'morph',
            duration: '1100'
          })
      )
      const first = options.shift()
      if (first) {
        for (const next of options) first.append('next', next.toString())
        link.search = first.toString()
      }
    }
  }
}

export const watchSearchArt = (root: HTMLElement) => {
  const list = root.querySelector('[data-slot=search-dialog-results]')
  const template = root.querySelector<HTMLTemplateElement>('template[data-search-art]')
  if (!list || !template) return

  // The preview lives beside the results, outside the empty-state slot. A closed search
  // dialog should not download the animation engine on every documentation page.
  const mount = () => {
    list.before(template)
    showDeferredDots(template)
    const art = root.querySelector<HTMLElement>('[data-search-preview]')
    const path = art?.querySelector('path')
    if (!art || !path) return
    observeSearchResults(list, art, path)
  }

  if (root.contains(root.ownerDocument.activeElement)) mount()
  else root.addEventListener('focusin', mount, { once: true })
}

const observeSearchResults = (list: Element, art: HTMLElement, path: SVGPathElement) => {
  const update = () => {
    const choice = list.querySelector('[aria-selected=true]') ?? list.querySelector('a')
    const label = choice?.querySelector('.ui-search-dialog__result-title')?.textContent ?? ''
    art.hidden = !label || list.hasAttribute('hidden')
    if (label) path.setAttribute('d', componentOutline(label, ''))
  }
  const observer = new MutationObserver(update)
  observer.observe(list, { subtree: true, childList: true, attributeFilter: ['aria-selected', 'hidden'] })
  update()
  document.addEventListener(
    'astro:before-swap',
    () => {
      observer.disconnect()
    },
    { once: true }
  )
}

/** A short, non-interactive flight, clipped to the visible page and cancelled when navigating again. */
const flight = (x: number, y: number, destination: Element) => {
  if (paused()) return
  const box = destination.getBoundingClientRect()
  if (!box.width || box.top >= innerHeight || box.bottom < 0) return
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;pointer-events:none;inset:0;z-index:60;width:100vw;height:100vh'
  const scale = Math.min(1, 1500 / innerWidth)
  canvas.width = innerWidth * scale
  canvas.height = innerHeight * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  document.body.append(canvas)
  const target = destination.querySelector('[data-dot-word]')?.parentElement?.querySelector('canvas')
  const marks: { x: number; y: number }[] = []
  if (target?.width && target.height) {
    const ctx2 = target.getContext('2d')
    const rect = target.getBoundingClientRect()
    const data = ctx2?.getImageData(0, 0, target.width, target.height).data
    if (data)
      for (let index = 3; index < data.length; index += 28) {
        if ((data[index] ?? 0) > 100)
          marks.push({
            x: rect.x + ((Math.floor(index / 4) % target.width) / target.width) * rect.width,
            y: rect.y + (Math.floor(index / 4 / target.width) / target.height) * rect.height
          })
      }
  }
  ctx.scale(scale, scale)
  ctx.fillStyle = `hsl(${getComputedStyle(destination).getPropertyValue('--brand')})`
  const start = performance.now()
  const draw = (now: number) => {
    const t = Math.min(1, (now - start) / 640)
    if (t >= 1 || paused() || !destination.isConnected) {
      canvas.remove()
      return
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    for (let i = 0; i < 130; i++) {
      const p = Math.min(1, Math.max(0, (t - (i % 13) * 0.012) * 1.2))
      const easing = p * p * (3 - 2 * p)
      const end = marks[Math.floor((i * marks.length) / 130)]
      const tx = end?.x ?? box.left + ((i + 0.5) / 130) * box.width,
        ty = end?.y ?? box.top + box.height * 0.6
      const spread = Math.sin(p * Math.PI)
      ctx.globalAlpha = Math.min(1, spread * 2)
      ctx.beginPath()
      ctx.arc(
        x + (tx - x) * easing + Math.sin(i * 3) * 60 * spread,
        y + (ty - y) * easing + (Math.cos(i * 4) * 65 - 75) * spread,
        1 + (i % 4) * 0.42,
        0,
        Math.PI * 2
      )
      ctx.fill()
    }
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}
let start: { x: number; y: number } | undefined
let stop: AbortController | undefined
export const initSiteArt = () => {
  stop?.abort()
  const session = new AbortController()
  stop = session
  const { signal } = session
  restyle()
  const observer = new MutationObserver(restyle)
  observer.observe(document.documentElement, {
    attributeFilter: ['data-theme', 'data-lumen-preset', 'data-lumen-scheme']
  })
  const footer = document.querySelector<HTMLElement>('.docs-site-footer')
  if (footer) observer.observe(footer, { childList: true, subtree: true })
  footer?.addEventListener(
    'click',
    event => {
      const action = event.target instanceof Element ? event.target.closest('button[data-footer-play]') : null
      if (!action) return
      const art = footer.querySelector<HTMLElement>('[data-play-art]')
      if (!art) return
      art.hidden = !art.hidden
      footer.toggleAttribute('data-dot-playing', !art.hidden)
      action.setAttribute('aria-pressed', String(!art.hidden))
    },
    { signal }
  )
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
    },
    { once: true }
  )
  const origin = start
  start = undefined
  const title = document.querySelector('main [data-route-word],main h1')
  if (origin && title)
    window.setTimeout(() => {
      if (!signal.aborted) flight(origin.x, origin.y, title)
    }, 130)
}
export const setDotOrigin = (source: unknown) => {
  if (!(source instanceof Element)) {
    start = undefined
    return
  }
  const box = source.getBoundingClientRect()
  start = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
