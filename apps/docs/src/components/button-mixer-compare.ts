import { darkMix, initialDesign, initialSettings, mix, presets, type SavedMix } from './button-mixer'
import { buttonStyles } from './button-mixer-code'
import { gallery } from './button-mixer-gallery'
import { paintButton } from './button-mixer-preview'
import type { Tokens } from './button-mixer-tokens'

// Keep the starter row and the recipes loaded into the editor in sync.
const starterColors = [
  ['#4134ce', '#9620b1', '#ffffff'],
  ['#dfdbff', '#f8d7f2', '#3e226e'],
  ['#006756', '#087547', '#ffffff'],
  ['#1a2745', '#202035', '#e2faff']
] as const

export function starter(index: number): SavedMix {
  const preset = presets[index] ?? presets[0]
  const [from, to, ink] = starterColors[index] ?? starterColors[0]
  const design = { ...initialDesign(preset), gradient: true, from, to, ink }
  return { base: index, design, name: '', settings: initialSettings(preset) }
}

export function setupComparison(root: HTMLElement, refresh: () => void) {
  const stages = root.querySelector<HTMLElement>('.stages')
  const toggle = root.querySelector<HTMLButtonElement>('[data-compare-toggle]')
  const heading = root.querySelector<HTMLElement>('[data-compare-heading]')
  const currentName = root.querySelector<HTMLElement>('[data-compare-current]')
  const pinnedName = root.querySelector<HTMLElement>('[data-compare-pinned]')
  const sheet = document.createElement('style')
  root.append(sheet)
  let current: SavedMix | undefined
  let pinned: SavedMix | undefined
  let timer = 0

  function pin(item?: SavedMix) {
    pinned = item ? structuredClone(item) : undefined
    stages?.toggleAttribute('data-comparing', Boolean(item))
    if (heading) heading.hidden = !item
    const label = toggle?.querySelector('[data-compare-label]')
    if (label) label.textContent = item ? 'End comparison' : 'Compare'
    toggle?.setAttribute('aria-pressed', String(Boolean(item)))
    refresh()
  }
  function compare(item: SavedMix) {
    pin(item)
    stages?.scrollIntoView({ block: 'start', behavior: 'instant' })
    toggle?.focus({ preventScroll: true })
  }
  toggle?.addEventListener('click', () => {
    if (pinned) pin()
    else pin(gallery.find(item => item.design.label !== current?.design.label))
  })
  root.querySelector('[data-pin-current]')?.addEventListener('click', () => {
    pin(current)
  })
  for (const action of root.querySelectorAll<HTMLButtonElement>('[data-compare-gallery]')) {
    action.addEventListener('click', () => {
      const item = gallery[Number(action.dataset.compareGallery)]
      if (item) compare(item)
    })
  }
  function rename(name: string) {
    if (!current) return
    current.name = name
    if (currentName) currentName.textContent = name || current.design.label
  }
  function update(item: SavedMix, tokens: Tokens, preview: string) {
    current = item
    window.clearTimeout(timer)
    for (const previous of root.querySelectorAll('[data-reference]')) previous.remove()
    if (!pinned) {
      sheet.textContent = ''
      return
    }
    rename(item.name)
    if (pinnedName) pinnedName.textContent = pinned.name || pinned.design.label
    const { design, settings, base } = pinned
    const preset = presets[base] ?? presets[0]
    const light = mix(preset, settings, design)
    const dark = darkMix(preset, settings, design)
    const css = buttonStyles(light, 'mix-reference', false, dark, { design, tokens, preview: true })
    if (sheet.textContent !== css) sheet.textContent = css
    const icon = Array.from(root.querySelectorAll<HTMLElement>('[data-mix-icon]'))
      .find(el => el.dataset.mixIcon === design.icon)
      ?.querySelector('.ui-icon')
    for (const stage of root.querySelectorAll('.stage')) {
      const sample = stage.querySelector(`[data-sample="${design.gradient ? 0 : base}"]`)?.cloneNode(true)
      if (!(sample instanceof HTMLButtonElement)) continue
      sample.removeAttribute('data-sample')
      sample.setAttribute('data-reference', '')
      sample.classList.remove('mix-current')
      sample.classList.add('mix-reference')
      sample.hidden = false
      sample.dataset.state = preview
      sample.disabled = preview === 'disabled'
      stage.append(sample)
      paintButton(sample, design, settings, '', icon ?? undefined)
      if (sample.disabled) sample.removeAttribute('data-ui-button-preview')
      sample.addEventListener('click', refresh)
    }
    if (preview === 'default') {
      const duration = Math.max(
        ...settings
          .filter(setting => setting.enabled)
          .map(setting => setting.duration + (setting.id === 'roll' ? design.label.length * 18 : 0)),
        0
      )
      timer = window.setTimeout(
        () => {
          for (const sample of root.querySelectorAll('[data-reference]'))
            sample.removeAttribute('data-ui-button-preview')
        },
        (duration * (tokens.tempo ?? 100)) / 100 + 350
      )
    }
  }
  return { compare, update, rename }
}
