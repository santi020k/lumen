import {
  darkMix,
  initialDesign,
  initialSettings,
  mix,
  mixerShapes,
  mixerSizes,
  presets,
  type SavedMix
} from './button-mixer'
import { buttonClass, buttonSource, buttonStyles } from './button-mixer-code'
import { setupComparison, starter } from './button-mixer-compare'
import { setupHistory } from './button-mixer-history'
import { paintButton } from './button-mixer-preview'
import { download, setupShelf } from './button-mixer-shelf'
import { setupStudio } from './button-mixer-studio'

function setupMixer() {
  const root = document.querySelector<HTMLElement>('#button-mixer')
  if (!root || root.hasAttribute('data-ready')) return
  const samples = root.querySelectorAll<HTMLButtonElement>('[data-sample]')
  const choices = root.querySelectorAll<HTMLButtonElement>('[data-preset]')
  const icons = root.querySelectorAll<HTMLButtonElement>('[data-mix-icon]')
  const code = root.querySelector('#mix-code code')
  const tracks = root.querySelectorAll<HTMLElement>('[data-effect]')
  const label = root.querySelector<HTMLInputElement>('#mix-label')
  const gradient = root.querySelector<HTMLInputElement>('#mix-gradient')
  const split = root.querySelector<HTMLInputElement>('#mix-split')
  const editor = root.querySelector<HTMLElement>('.editor')
  const night = '[data-palette="dark"]'
  let hasDark = false
  const angle = root.querySelector<HTMLInputElement>('#mix-angle')
  const degrees = root.querySelector<HTMLOutputElement>('output[data-angle]')
  const colors = root.querySelectorAll<HTMLInputElement>('[data-stop]')
  const size = Array.from(root.querySelectorAll<HTMLInputElement>('[name=mix-size]'))
  const shape = Array.from(root.querySelectorAll<HTMLInputElement>('[name=mix-shape]'))
  if (!split || !editor || !label || !gradient || !angle || !degrees || !code) return
  root.setAttribute('data-ready', '')
  let current = 0
  let icon: string = presets[0].icon
  let timer = 0

  const studio = setupStudio(root, () => {
    shelf?.selectSingleFile()
    render()
  })
  const snapshot = (): SavedMix => {
    const preset = presets[current] ?? presets[0]
    const design = initialDesign(preset)
    const overrides = studio.snapshot()
    if (overrides) design.states = overrides
    design.label = label.value.trim() || preset.label
    design.icon = icon
    design.gradient = gradient.checked
    design.angle = angle.valueAsNumber
    if (split.checked) design.dark = { from: design.from, to: design.to, ink: design.ink }
    for (const input of colors) {
      const palette = input.closest(night) ? design.dark : design
      const key = input.dataset.stop
      if (palette && (key === 'from' || key === 'to' || key === 'ink')) palette[key] = input.value
    }
    design.size = mixerSizes.find(value => size.some(input => input.checked && input.value === value)) ?? design.size
    design.shape =
      mixerShapes.find(value => shape.some(input => input.checked && input.value === value)) ?? design.shape
    const settings = initialSettings(preset)
    tracks.forEach((track, index) => {
      const setting = settings[index]
      const color = track.querySelector<HTMLInputElement>('input[type=color]')
      const duration = track.querySelector<HTMLInputElement>('input[type=range]')
      if (!setting || !duration || !color) return
      setting.enabled = Boolean(track.querySelector('input[type=checkbox]:checked'))
      const dark = track.querySelector<HTMLInputElement>(`${night} input[type=color][data-custom]`)
      if (split.checked && dark) setting.darkColor = dark.value
      setting.duration = duration.valueAsNumber
      setting.reversed = Boolean(track.querySelector('input[value=reverse]:checked'))
      if (color.hasAttribute('data-custom')) setting.color = color.value
    })
    return { base: current, name: '', design, settings }
  }

  const format = () => root.querySelector<HTMLInputElement>('[name=mix-format]:checked')?.value ?? 'astro'
  const useCss = root.querySelector<HTMLInputElement>('[data-use-css]')
  const globalTokens = root.querySelector<HTMLInputElement>('[data-global-tokens]')
  const help = root.querySelector<HTMLElement>('[data-output-help]')
  const cssStatus = root.querySelector<HTMLElement>('[data-css-status]')
  const title = root.querySelector<HTMLInputElement>('[data-save-name]')
  const language = root.querySelector<HTMLElement>('#mix-code .ui-code__language')
  const output = ({ design, settings, base } = snapshot()) => {
    const recipe = mix(presets[base] ?? presets[0], settings, design)
    const dark = design.dark ? darkMix(presets[base] ?? presets[0], settings, design) : undefined
    const savedClass = shelf?.className()
    const name = savedClass ?? buttonClass(title?.value.trim() || design.label)
    const tokens = studio.tokens()
    const required = Boolean(dark ?? design.states) || Object.keys(tokens).length > 0
    const css = buttonStyles(recipe, name, Boolean(globalTokens?.checked), dark, { design, tokens })
    const target = format()
    const separate = required || Boolean(useCss?.checked)
    if (required && useCss) useCss.checked = true
    const file = savedClass && separate && shelf?.usesLibrary() ? 'lumen-buttons' : name
    if (useCss) useCss.disabled = required || target === 'css'
    code.textContent = target === 'css' ? css : buttonSource(recipe, design, target, separate ? name : '', file)
    let formatLabel = 'Astro'
    let setup = 'Import Button, Icon and TextRoll from @santi020k/lumen-astro.'
    if (target === 'elements') {
      formatLabel = 'HTML'
      setup = 'Load Lumen Elements styles and register Button, Icon and TextRoll with defineLumenElements.'
    } else if (target === 'react') {
      formatLabel = 'JSX'
      setup = 'Paste this component into a JSX file.'
    } else if (target === 'css') formatLabel = `${name}.css`
    if (language) language.textContent = formatLabel
    if (separate) setup += ` Load ${file}.css after Lumen.`
    if (dark) setup += ' The CSS class switches palettes with your theme.'
    const scope = globalTokens?.checked
      ? 'Effect tokens apply to every matching effect, including TextRoll.'
      : 'The class uses reusable tokens declared on :root.'
    if (help)
      help.textContent =
        target === 'css'
          ? `Load ${name}.css after Lumen. ${scope} Switch back to a framework for the matching markup.`
          : setup
    if (cssStatus) cssStatus.textContent = ''
    return { name, css, recipe, dark }
  }
  root.querySelector('[data-download-css]')?.addEventListener('click', () => {
    shelf?.selectSingleFile()
    if (useCss) useCss.checked = true
    const { name, css } = output()
    download(`${name}.css`, `${css}\n`, 'text/css')
    if (cssStatus) cssStatus.textContent = `Downloaded ${name}.css. The framework examples now use .${name}.`
  })
  root.querySelector('[data-open-file]')?.addEventListener('click', () => {
    root.querySelector<HTMLInputElement>('[data-import-mix]')?.click()
  })
  const comparison = setupComparison(root, () => {
    render()
  })
  let source: HTMLInputElement | undefined
  const render = () => {
    const state = snapshot()
    const { design, settings } = state
    const preview = root.querySelector<HTMLInputElement>('[name=mix-state]:checked')?.value ?? 'default'
    editor.toggleAttribute('data-split', split.checked)
    for (const group of editor.querySelectorAll<HTMLElement>(night)) group.hidden = !split.checked
    degrees.value = `${design.angle}°`
    root.querySelector('[data-gradient-options]')?.toggleAttribute('hidden', !design.gradient)
    tracks.forEach((track, index) => {
      const setting = settings[index]
      if (!setting) return
      const unavailable = setting.id === 'launch' && icon === 'none'
      const output = track.querySelector('output')
      if (output) output.value = `${setting.duration} ms`
      for (const auto of track.querySelectorAll<HTMLButtonElement>('[data-theme-color]')) {
        auto.disabled = unavailable || !setting.enabled
        auto.setAttribute('aria-pressed', String(!(auto.closest(night) ? setting.darkColor : setting.color)))
      }
      for (const input of track.querySelectorAll('input')) {
        input.disabled = unavailable || (input.type !== 'checkbox' && !setting.enabled)
      }
    })
    const { recipe: result, dark } = output(state)
    for (const button of choices)
      button.setAttribute('aria-pressed', String(!shelf?.selected() && Number(button.dataset.preset) === current))
    let glyph: Element | undefined
    for (const button of icons) {
      const selected = button.dataset.mixIcon === icon
      button.setAttribute('aria-pressed', String(selected))
      if (selected) glyph = button.querySelector('.ui-icon') ?? undefined
    }
    window.clearTimeout(timer)
    for (const button of samples) {
      // Gradients use the neutral base, without the recipe's tone or wave fill.
      button.hidden = Number(button.dataset.sample) !== (design.gradient ? 0 : current)
      if (button.hidden) continue
      button.classList.add('mix-current')
      button.dataset.state = preview
      button.disabled = preview === 'disabled'
      paintButton(button, design, settings, '', glyph)
      if (button.disabled) button.removeAttribute('data-ui-button-preview')
    }
    studio.update(buttonStyles(result, 'mix-current', false, dark, { design, tokens: studio.tokens(), preview: true }))
    comparison.update({ ...state, name: title?.value.trim() ?? '' }, studio.tokens(), preview)
    record(source)
    source = undefined
    if (preview !== 'default') return
    const duration = Math.max(
      ...settings.filter(s => s.enabled).map(s => s.duration + (s.id === 'roll' ? design.label.length * 18 : 0)),
      0
    )
    timer = window.setTimeout(
      () => {
        for (const button of samples) button.removeAttribute('data-ui-button-preview')
      },
      (duration * (studio.tokens().tempo ?? 100)) / 100 + 350
    )
  }

  const load = ({ base, design, settings }: SavedMix) => {
    studio.load(design.states)
    current = base
    icon = design.icon
    label.value = design.label
    label.placeholder = presets[base]?.label ?? ''
    split.checked = Boolean(design.dark)
    hasDark = split.checked
    gradient.checked = design.gradient
    angle.value = String(design.angle)
    for (const input of colors) {
      const key = input.dataset.stop
      if (key === 'from' || key === 'to' || key === 'ink')
        input.value = input.closest(night) && design.dark ? design.dark[key] : design[key]
    }
    for (const input of size) input.checked = input.value === design.size
    for (const input of shape) input.checked = input.value === design.shape
    tracks.forEach((track, index) => {
      const setting = settings[index]
      if (!setting) return
      for (const input of track.querySelectorAll('input')) {
        if (input.type === 'checkbox') input.checked = setting.enabled
        else if (input.type === 'radio') input.checked = setting.reversed === (input.value === 'reverse')
        else if (input.type === 'range') input.value = String(setting.duration)
        else {
          const ink = input.closest(night) ? setting.darkColor : setting.color
          input.value = ink ?? input.defaultValue
          input.toggleAttribute('data-custom', Boolean(ink))
        }
      }
    })
    render()
  }
  const shelf = setupShelf(root, snapshot, load, studio.tokens, studio.receive, render, comparison.compare)
  const record = setupHistory(
    root,
    () => ({
      mix: snapshot(),
      selection: shelf?.selection(),
      globals: studio.tokenState(),
      text: label.value
    }),
    entry => {
      if (entry.selection && !shelf?.restore(entry.selection)) return false
      studio.restore(entry.globals.tokens, entry.globals.original)
      load(entry.mix)
      label.value = entry.text
      const shareField = root.querySelector<HTMLInputElement>('[data-share-url]')
      if (shareField) shareField.hidden = true
      return true
    }
  )
  const reset = (base: number) => {
    const preset = presets[base]
    if (!preset) return
    shelf?.clear()
    load(starter(base))
  }
  for (const auto of root.querySelectorAll('[data-theme-color]')) {
    auto.addEventListener('click', () => {
      auto.closest('.color')?.querySelector('input[type=color]')?.toggleAttribute('data-custom')
      render()
    })
  }
  split.addEventListener('input', () => {
    if (!split.checked || hasDark) return
    gradient.checked = true
    hasDark = true
    const light = editor.querySelectorAll<HTMLInputElement>('[data-palette="light"] input')
    editor.querySelectorAll<HTMLInputElement>('[data-palette="dark"] input').forEach((input, index) => {
      const source = light[index]
      if (!source) return
      input.value = source.value
      input.toggleAttribute('data-custom', source.hasAttribute('data-custom'))
    })
  })
  for (const choice of choices)
    choice.addEventListener('click', () => {
      reset(Number(choice.dataset.preset))
    })
  for (const button of icons)
    button.addEventListener('click', () => {
      icon = button.dataset.mixIcon ?? 'none'
      render()
    })
  for (const button of samples) button.addEventListener('click', render)
  root.querySelector('[data-replay-mix]')?.addEventListener('click', render)
  root.querySelector('[data-reset-mix]')?.addEventListener('click', () => {
    const item = shelf?.selected()
    if (item) load(item)
    else reset(current)
  })
  root.addEventListener('input', event => {
    const input = event.target
    if (!(input instanceof HTMLInputElement) || input.type === 'file' || input.hasAttribute('data-folder-name')) return
    if (input.closest('.studio') && input.name !== 'mix-scope') shelf?.selectSingleFile()
    if (input.name === 'mix-state' && input.value === 'default') {
      render()
      window.clearTimeout(timer)
      for (const button of root.querySelectorAll('[data-sample],[data-reference]'))
        button.removeAttribute('data-ui-button-preview')
      return
    }
    if (input === title || input.closest('.output')) {
      if (input === title) {
        comparison.rename(input.value.trim())
        record(input)
      }
      if (input === globalTokens) shelf?.selectSingleFile()
      if (useCss && (input === globalTokens || (input.name === 'mix-format' && format() === 'css')))
        useCss.checked = true
      if (globalTokens && input === useCss && !input.checked) globalTokens.checked = false
      output()
      return
    }
    const shareField = root.querySelector<HTMLInputElement>('[data-share-url]')
    if (shareField) shareField.hidden = true
    source = input
    if (input.type === 'color' && input.closest('[data-effect]')) input.setAttribute('data-custom', '')
    render()
  })
  render()
}

function watchMixer() {
  const root = document.querySelector('#button-mixer')
  if (!root || root.hasAttribute('data-ready')) return
  if (location.hash === '#button-mixer' || typeof IntersectionObserver === 'undefined') {
    setupMixer()
    return
  }

  const controller = new AbortController()
  const observer = new IntersectionObserver(
    entries => {
      if (entries.some(entry => entry.isIntersecting)) activate()
    },
    { rootMargin: '800px' }
  )
  function activate() {
    controller.abort()
    setupMixer()
  }
  controller.signal.addEventListener('abort', () => {
    observer.disconnect()
  })
  root.addEventListener('focusin', activate, { signal: controller.signal })
  root.addEventListener('pointerdown', activate, { signal: controller.signal })
  document.addEventListener(
    'astro:before-swap',
    () => {
      controller.abort()
    },
    { signal: controller.signal }
  )
  observer.observe(root)
}

document.addEventListener('astro:page-load', watchMixer)
