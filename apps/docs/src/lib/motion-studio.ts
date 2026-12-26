import {
  bindLumenSplitTextLines,
  lumenSplitTextStyleProperties,
  normalizeLumenSplitTextBy,
  splitLumenText
} from '@santi020k/lumen-core'
import { createLumenRevealController } from '@santi020k/lumen-core/reveal'

// Clone the public Astro component's own masks so custom text never enters an HTML parser.
const clone = (source: ParentNode, selector: string) => {
  const node = source.querySelector(selector)?.cloneNode(true)
  if (!(node instanceof HTMLElement)) throw new Error(`Missing SplitText part ${selector}`)
  return node
}

const makeTitle = (source: ParentNode, text: string, unit: string, stagger: number) => {
  const by = normalizeLumenSplitTextBy(unit)
  const { parts, count } = splitLumenText(text, { by })
  const title = clone(source, '[data-ui-split-text]')
  const visual = title.querySelector('.ui-split-text__visual')
  const label = title.querySelector('.ui-split-text__label')
  if (!visual || !label) throw new Error('Missing SplitText content')
  label.textContent = text
  title.dataset.by = by
  visual.replaceChildren()
  for (const part of parts) {
    if (part.kind === 'space') {
      const space = clone(source, '.ui-split-text__visual > [data-ui-split-value]')
      space.dataset.uiSplitValue = part.value
      visual.append(space)
      continue
    }
    const word = clone(source, '.ui-split-text__word')
    word.replaceChildren()
    for (const item of part.items) {
      const mask = clone(source, '.ui-split-text__mask')
      const glyph = mask.querySelector<HTMLElement>('[data-ui-split-value]')
      if (!glyph) continue
      glyph.dataset.uiSplitValue = item.value
      glyph.style.setProperty('--ui-split-index', String(item.index))
      word.append(mask)
    }
    visual.append(word)
  }
  for (const [name, value] of Object.entries(lumenSplitTextStyleProperties({ count, stagger, maxDelay: 900 })))
    title.style.setProperty(name, value)
  return title
}

export const mountMotionStudio = (root: HTMLElement) => {
  const preview = root.querySelector<HTMLElement>('.window')
  const sheet = root.querySelector<HTMLElement>('[data-curve]')
  const heading = root.querySelector<HTMLElement>('#studio-heading')
  const source = root.querySelector('template')?.content
  const code = root.querySelector('#studio-code code')
  if (!preview || !sheet || !heading || !source || !code) return
  root.dataset.ready = 'true'
  const read = (id: string) => root.querySelector<HTMLInputElement | HTMLSelectElement>(`#studio-${id}`)?.value ?? ''
  let cleanup: (() => void) | undefined
  const render = () => {
    cleanup?.()
    const text = read('title-input').trim() || 'Next chapter.'
    const by = read('by') === 'character' ? 'char' : read('by')
    const stagger = Number(read('stagger'))
    const effect = read('effect')
    const direction = read('direction')
    const trigger = read('trigger')
    const duration = read('duration')
    const ease = read('ease')
    const easing = ease === 'linear' ? 'linear' : `var(--ui-ease-${ease})`
    const depth = Number(read('depth'))
    const range = Number(read('range'))
    const edge = read('edge')
    const surface = read('surface')
    const motion = read('motion')
    const hero = read('hero')
    const width = read('width')
    preview.dataset.width = width
    preview.dataset.hero = width === 'phone' ? 'still' : hero
    if (motion === 'inherit') delete preview.dataset.uiMotion
    else preview.dataset.uiMotion = motion
    sheet.dataset.curve = edge
    sheet.dataset.surface = surface
    sheet.style.setProperty('--ui-curve-depth', `${depth}rem`)
    sheet.style.setProperty('--ui-curve-range', `calc(var(--hero-height) * ${range / 100})`)
    const overlap = edge === 'bottom' ? '0px' : '3rem'
    sheet.style.setProperty('--ui-curve-overlap', overlap)
    const title = makeTitle(source, text, by, stagger)
    title.dataset.effect = effect
    title.dataset.direction = direction
    title.dataset.trigger = trigger === 'scroll' ? 'none' : trigger
    if (trigger === 'scroll') title.dataset.scrub = 'true'
    title.style.setProperty(
      '--ui-motion-duration',
      `var(--ui-duration${duration === 'standard' ? '' : `-${duration}`})`
    )
    title.style.setProperty('--ui-ease-emphasized', ease === 'emphasized' ? '' : easing)
    heading.replaceChildren(title)
    const lines = by === 'line' ? bindLumenSplitTextLines(title) : undefined
    const reveal = trigger === 'visible' ? createLumenRevealController(title) : undefined
    cleanup = () => {
      lines?.()
      reveal?.destroy()
    }
    for (const output of root.querySelectorAll('output')) {
      const input = document.getElementById(output.htmlFor.value)
      if (input instanceof HTMLInputElement) {
        output.value = `${input.value}${output.dataset.unit ?? ''}`
        input.setAttribute('aria-valuetext', output.value)
      }
    }
    const label = JSON.stringify(text).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e')
    const motionAttr = motion === 'inherit' ? '' : ` data-ui-motion="${motion}"`
    const heroAttr = hero === 'still' ? ' data-hero="still"' : ''
    const imagesAttr = hero === 'mosaic' ? ` images={${root.dataset.heroImages ?? '[]'}}` : ''
    const timing = trigger === 'scroll' ? 'trigger="none" data-scrub="true"' : `trigger="${trigger}"`
    const easingAttr = ease === 'emphasized' ? '' : ` style="--ui-ease-emphasized: ${easing}"`
    code.textContent = `---
import { SplitText, ViewProgress } from '@santi020k/lumen-astro'
import MotionHero from './MotionHero.astro'
---

<div${motionAttr}${heroAttr}>
  <MotionHero${imagesAttr} />
  <ViewProgress as="section" data-curve="${edge}" data-surface="${surface}"
    style="--ui-curve-depth: ${depth}rem; --ui-curve-range: ${range}vh; --ui-curve-overlap: ${overlap}">
    <SplitText as="h2" text={${label}} by="${by}" ${timing}
      data-effect="${effect}" data-direction="${direction}"
      duration="${duration}" stagger={${stagger}} maxDelay={900}${easingAttr} />
  </ViewProgress>
</div>`
  }
  const controls = root.querySelector('.controls')
  controls?.addEventListener('input', event => {
    if (event.target instanceof HTMLInputElement) render()
  })
  controls?.addEventListener('change', event => {
    if (event.target instanceof HTMLSelectElement) render()
  })
  root.querySelector('[data-replay]')?.addEventListener('click', () => {
    preview.scrollTop = sheet.getBoundingClientRect().top - preview.getBoundingClientRect().top + preview.scrollTop - 24
    render()
  })
  // Keep the visible section in place when a preference removes or restores the pinned hero.
  const track = preview.querySelector<HTMLElement>('.hero-track')
  let height = track?.offsetHeight ?? 0
  const observer = new ResizeObserver(() => {
    if (!track) return
    const next = track.offsetHeight
    if (height > 0 && next > 0 && preview.scrollTop + preview.clientHeight > height) {
      preview.scrollTop += next - height
    }
    height = next
  })
  if (track) observer.observe(track)
  document.addEventListener(
    'astro:before-swap',
    () => {
      observer.disconnect()
      cleanup?.()
    },
    { once: true }
  )
  render()
  const boundary = sheet.getBoundingClientRect().top - preview.getBoundingClientRect().top
  preview.scrollTop = Math.max(0, boundary - preview.clientHeight * 0.58)
}
