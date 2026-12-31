import { buttonLibrary } from './button-mixer-code'
import { gradientStops, measureContrast, resolveColor } from './button-mixer-contrast'
import { fixContrast } from './button-mixer-fix'
import { gallery } from './button-mixer-gallery'
import {
  fields,
  type Mode,
  metrics,
  modes,
  type Overrides,
  type Palette,
  parseTokens,
  states,
  type Tokens
} from './button-mixer-tokens'

const storageKey = 'lumen.button-tokens.v1'
const hex = (css: string) => {
  const color = resolveColor(css)
  if (!color?.a) return '#000000'
  return `#${[color.r, color.g, color.b].map(channel => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
}
function readPalette(sample: HTMLElement): Palette {
  const style = getComputedStyle(sample)
  const [from = style.backgroundColor, to = from] = gradientStops(style.backgroundImage)
  return { from: hex(from), to: hex(to), ink: hex(style.color), border: hex(style.borderTopColor) }
}

export function setupStudio(root: HTMLElement, refresh: () => void) {
  const status = root.querySelector('[data-token-status]')
  const gallerySheet = document.createElement('style')
  root.append(gallerySheet)
  const recipes = gallery.map((mix, index) => ({ ...mix, name: `studio-demo-${index}` }))
  let lastTokens = ''
  function paintGallery() {
    const signature = JSON.stringify(tokens)
    if (signature === lastTokens) return
    lastTokens = signature
    const library = buttonLibrary(recipes, tokens)
    gallerySheet.textContent = library.css
    for (const sample of root.querySelectorAll<HTMLElement>('.swatch [data-gallery-apply]')) {
      const name = library.classes[Number(sample.dataset.galleryApply)]
      if (!name) continue
      sample.removeAttribute('style')
      sample.classList.add(name)
    }
  }
  const sheet = document.createElement('style')
  root.append(sheet)
  let tokens: Tokens = {}
  let local: Overrides = {}
  try {
    tokens = parseTokens(JSON.parse(localStorage.getItem(storageKey) ?? '{}'))
  } catch {
    if (status) status.textContent = 'Global tokens are available for this session only.'
  }
  const active = () =>
    states.find(state => root.querySelector(`[name=mix-state][value="${state}"]:checked`)) ?? 'default'
  const shared = () => Boolean(root.querySelector('[name=mix-scope][value=global]:checked'))
  const banner = root.querySelector<HTMLElement>('[data-token-preview]')
  let original: Tokens | undefined
  const persist = () => {
    if (original) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(tokens))
    } catch {
      if (status) status.textContent = 'Global tokens could not be saved in this browser.'
    }
  }
  const paletteBox = (mode: Mode) => root.querySelector<HTMLElement>(`[data-mode=${mode}]`)
  const change = (mode: Mode, palette?: Palette) => {
    const state = active()
    let overrides = shared() ? (tokens.states ?? {}) : local
    const entry = overrides[state] ?? {}
    if (palette) entry[mode] = palette
    else if (mode === 'light') delete entry.light
    else delete entry.dark
    if (entry.dark || entry.light) overrides[state] = entry
    else {
      const retained: Overrides = {}
      for (const other of states) {
        const value = overrides[other]
        if (other !== state && value) retained[other] = value
      }
      overrides = retained
    }
    if (shared()) {
      if (Object.keys(overrides).length) tokens.states = overrides
      else delete tokens.states
      persist()
    } else local = overrides
  }
  for (const mode of modes) {
    const box = paletteBox(mode)
    box?.addEventListener('input', () => {
      const get = (key: string) => box.querySelector<HTMLInputElement>(`[data-tint=${key}]`)?.value ?? '#000000'
      change(mode, { from: get('from'), to: get('to'), ink: get('ink'), border: get('border') })
    })
    box?.querySelector('[data-clear-mode]')?.addEventListener('click', () => {
      change(mode)
      refresh()
    })
  }
  for (const state of states) {
    root.querySelector(`[data-check-state=${state}]`)?.addEventListener('click', () => {
      root.querySelector<HTMLInputElement>(`[name=mix-state][value=${state}]`)?.click()
    })
  }
  const controls = metrics.map(({ key, unit, value }) => {
    const enable = root.querySelector<HTMLInputElement>(`[data-enable=${key}]`)
    const input = root.querySelector<HTMLInputElement>(`[data-metric=${key}]`)
    const output = root.querySelector<HTMLOutputElement>(`[data-value=${key}]`)
    const sync = () => {
      if (!enable || !input || !output) return
      enable.checked = tokens[key] !== undefined
      input.disabled = !enable.checked
      input.value = String(tokens[key] ?? value)
      output.value = `${input.value}${unit}`
    }
    const edit = () => {
      if (!enable || !input) return
      if (enable.checked) tokens[key] = input.valueAsNumber
      else tokens = parseTokens({ ...tokens, [key]: undefined })
      persist()
      sync()
    }
    enable?.addEventListener('input', edit)
    input?.addEventListener('input', edit)
    sync()
    return sync
  })
  function setTokens(next: Tokens, previous?: Tokens) {
    original = previous
    tokens = structuredClone(next)
    if (banner) banner.hidden = !original
    for (const sync of controls) sync()
    persist()
  }
  root.querySelector('[data-keep-tokens]')?.addEventListener('click', () => {
    setTokens(tokens)
    refresh()
  })
  root.querySelector('[data-revert-tokens]')?.addEventListener('click', () => {
    if (original) setTokens(original)
    refresh()
  })
  const fixes = new Map<Element, Palette>()
  for (const state of states)
    for (const mode of modes) {
      const action = root.querySelector<HTMLButtonElement>(`[data-score=${state}] [data-fix=${mode}]`)
      action?.addEventListener('click', () => {
        const palette = fixes.get(action)
        if (!palette) return
        const radio = root.querySelector<HTMLInputElement>(`[name=mix-state][value=${state}]`)
        if (radio) radio.checked = true
        if (shared() && local[state]?.[mode]) {
          const scope = root.querySelector<HTMLInputElement>('[name=mix-scope][value=local]')
          if (scope) scope.checked = true
        }
        change(mode, fixContrast(palette))
        refresh()
        root.querySelector<HTMLButtonElement>(`[data-check-state=${state}]`)?.focus({ preventScroll: true })
      })
    }
  root.querySelector('[data-clear-tokens]')?.addEventListener('click', () => {
    tokens = {}
    persist()
    for (const sync of controls) sync()
    refresh()
  })
  function update(css: string) {
    paintGallery()
    if (sheet.textContent !== css) sheet.textContent = css
    const state = active()
    const heading = root.querySelector('[data-current-state]')
    if (heading) heading.textContent = `${state.charAt(0).toUpperCase()}${state.slice(1)} colors`
    const note = root.querySelector('[data-scope-note]')
    if (note) note.textContent = shared() ? 'Preset overrides take priority.' : 'Reset to inherit shared colors.'
    for (const mode of modes) {
      const sample = root.querySelector<HTMLButtonElement>(
        `.stage[data-theme=lumen-${mode}] [data-sample]:not([hidden])`
      )
      if (!sample) continue
      // Measure the same component with transitions off, without moving focus or changing the visible preview.
      const probe = sample.cloneNode(false)
      if (!(probe instanceof HTMLButtonElement)) continue
      probe.removeAttribute('data-sample')
      probe.removeAttribute('data-ui-button-preview')
      probe.tabIndex = -1
      probe.setAttribute('aria-hidden', 'true')
      probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;transition:none;animation:none'
      sample.after(probe)
      for (const target of states) {
        probe.disabled = target === 'disabled'
        probe.dataset.state = target
        const row = root.querySelector(`[data-score=${target}]`)
        row?.toggleAttribute('data-active', target === state)
        const cell = row?.querySelector<HTMLElement>(`[data-ratio=${mode}]`)
        if (!cell) continue
        const score = measureContrast(probe)
        const exempt = probe.disabled
        let grade = 'Low'
        if (exempt) grade = 'Info'
        else if (score >= 7) grade = 'AAA'
        else if (score >= 4.5) grade = 'AA'
        const result = score >= 4.5 ? 'pass' : 'fail'
        cell.dataset.grade = !score || exempt ? 'info' : result
        const value = score ? `${(Math.floor(score * 100) / 100).toFixed(2)}:1 ${grade}` : 'Unknown'
        if (cell.textContent !== value) cell.textContent = value
        cell.setAttribute('aria-label', `${mode} ${target} contrast ${cell.textContent}`)
        const action = row?.querySelector<HTMLButtonElement>(`[data-fix=${mode}]`)
        if (action) {
          action.hidden = !score || score >= 4.5
          if (action.hidden) fixes.delete(action)
          else fixes.set(action, readPalette(probe))
        }
        if (target !== state) continue
        const box = paletteBox(mode)
        const custom = local[state]?.[mode]
        const global = tokens.states?.[state]?.[mode]
        const palette = (shared() ? global : (custom ?? global)) ?? readPalette(probe)
        const origin = box?.querySelector('[data-origin]')
        if (origin) {
          if (custom) origin.textContent = shared() ? 'Overridden' : 'Preset'
          else origin.textContent = global ? 'Global' : 'Base'
        }
        const clear = box?.querySelector<HTMLButtonElement>('[data-clear-mode]')
        if (clear) clear.disabled = !(shared() ? global : custom)
        for (const field of fields) {
          const input = box?.querySelector<HTMLInputElement>(`[data-tint=${field}]`)
          if (input && input.value !== palette[field]) input.value = palette[field]
        }
      }
      probe.remove()
    }
  }
  return {
    update,
    tokens: () => tokens,
    tokenState: () => ({ tokens, original }),
    restore: (next: Tokens, previous?: Tokens) => {
      if (previous) setTokens(previous)
      setTokens(next, previous)
    },
    receive: (next: Tokens, preview: boolean) => {
      setTokens(next, preview ? (original ?? tokens) : undefined)
    },
    load: (colors?: Overrides) => {
      local = structuredClone(colors ?? {})
    },
    snapshot: () => (Object.keys(local).length ? structuredClone(local) : undefined)
  }
}
