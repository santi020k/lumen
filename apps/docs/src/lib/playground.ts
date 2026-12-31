import { studioModel, visibleControls } from './playground-model'
import { bindPreview } from './playground-preview'

const pick = (form: HTMLFormElement, name: string, value: string) => {
  for (const input of form.querySelectorAll('input')) {
    if (input.name === name && input.type === 'radio' && input.value === value) input.checked = true
  }
}
const read = (form: HTMLFormElement, name: string) => {
  const value = new FormData(form).get(name)
  return typeof value === 'string' ? value : ''
}
const sharePrefix = '#playground?'

const initialize = (root: HTMLDetailsElement) => {
  const form = root.querySelector('form')
  const output = root.querySelector<HTMLTextAreaElement>('[data-editable]')
  const copy = root.querySelector<HTMLElement>('[data-copy-source]')
  const status = root.querySelector<HTMLElement>('[data-feedback]')
  const engine = root.querySelector<HTMLElement>('[data-engine]')
  const name = root.dataset.studio ?? ''
  const example = root.closest('[data-framework-example]')
  const simulated = root.querySelector<HTMLElement>('[data-simulated]')
  const preview = simulated ?? example?.querySelector<HTMLElement>('[data-playground-preview]')
  if (!form || !output || !copy || !status || !engine || !preview || root.dataset.ready) return
  root.dataset.ready = 'true'
  const panels = Array.from(form.querySelectorAll<HTMLElement>('[data-panel]'))
  let values: Record<string, string> = {}
  const drafts = new Map<string, string>()
  const first = panels[0]?.dataset.panel ?? ''
  const target = () => read(form, 'target') || first
  const alternate = document.createElement('div')
  alternate.dataset.studioRuntime = ''
  alternate.hidden = true
  const shared = location.hash.startsWith(sharePrefix)
  const params = new URLSearchParams(shared ? location.hash.slice(sharePrefix.length) : '')
  const initial = () => example?.querySelector('[data-framework-label]')?.textContent?.trim() ?? first
  const width = () => preview.dataset.playgroundViewport ?? read(form, 'width').toLowerCase()
  const updateWidth = () => {
    const size = width()
    const host = simulated ?? alternate
    host.style.maxWidth =
      new Map([
        ['phone', '22rem'],
        ['tablet', '42rem']
      ]).get(size) ?? '100%'
    host.style.marginInline = 'auto'
    if (host !== alternate) host.style.width = '100%'
  }
  const state = (host: HTMLElement, mode: string) => {
    if (mode === 'Default') {
      delete host.dataset.studioState
      host.removeAttribute('aria-busy')
      host.inert = false
      return
    }
    host.dataset.studioState = mode
    host.inert = mode === 'Disabled' || mode === 'Loading'
    host.setAttribute('aria-busy', String(mode === 'Loading'))
    if (mode === 'Focus')
      host
        .querySelector<HTMLElement>('input:not([disabled]),button:not([disabled]),[tabindex="0"],a[href],summary')
        ?.focus({ preventScroll: true })
  }
  let dispose: (() => void) | undefined
  let restore: (() => void) | undefined
  let version = 0
  let update: (() => void) | undefined
  const clear = () => {
    version++
    dispose?.()
    dispose = undefined
    restore?.()
    restore = undefined
    alternate.remove()
    alternate.replaceChildren()
    state(preview, 'Default')
    preview.style.removeProperty('font-size')
    preview.hidden = false
  }
  const select = () => {
    clear()
    const label = target()
    const panel = panels.find(item => item.dataset.panel === label)
    if (!panel) return
    for (const item of panels) item.hidden = item !== panel
    const code = panel.dataset.source ?? ''
    const model = studioModel(name, { label, code })
    const controls = visibleControls(model)
    const fields = Array.from(panel.querySelectorAll<HTMLElement>('[data-key]'))
    const epoch = version
    let host = preview
    let runtime = 'Simulated · Astro'
    if (simulated) runtime = 'Simulated'
    else if (label === 'Astro') runtime = 'Astro'
    else if (['React', 'Elements', 'Dioxus'].includes(label)) runtime = 'Shared Astro'
    const reference = panels.find(item => item.dataset.panel === 'Astro')?.dataset.source
    const original =
      reference && label !== 'Astro' ? studioModel(name, { code: reference, label: 'Astro' }).controls : controls
    let apply = bindPreview(
      preview,
      controls.map(control => original.find(item => item.key === control.key) ?? control)
    )
    restore = () => apply({})
    for (const [index, control] of controls.entries()) {
      const value = values[control.key] ?? control.value
      for (const input of fields[index]?.querySelectorAll('input') ?? []) {
        if (input.type === 'radio')
          input.checked = input.value === (control.options?.includes(value) ? value : control.value)
        else if (input.type === 'checkbox') input.checked = value === 'true'
        else input.value = value
      }
    }
    update = () => {
      const generated = model.render(values)[0]?.code ?? code
      const draft = drafts.get(label)
      output.value = draft ?? generated
      copy.dataset.copyValue = output.value
      const partial = apply(values)
      const mode = read(form, 'state')
      state(host, mode)
      const spacing = read(form, 'preset')
      if (spacing === 'Compact') host.style.fontSize = '0.875em'
      else if (spacing === 'Long text') host.style.fontSize = '1.25em'
      else host.style.removeProperty('font-size')
      updateWidth()
      engine.textContent = `${runtime} preview${partial && !simulated ? ' · Some edits are code only' : ''}`
      status.textContent = draft === undefined ? '' : 'Local draft · Reset to use generated code'
      if (simulated) {
        const sample = simulated.querySelector('[data-sample]')
        const text = controls
          .filter(control => control.kind === 'text')
          .map(control => values[control.key] || control.value)
        if (sample) {
          const caption = sample.closest('button') ? text[0] : text.slice(0, 3).join(' · ')
          sample.textContent = caption || values['preview.preset'] || label
        }
        const spacingControl = controls.find(control => /\.(?:space|spacing)$/u.test(control.key))
        const gap = spacingControl && Number(values[spacingControl.key] ?? spacingControl.value)
        simulated.style.gap = gap === undefined ? '' : `${Math.min(64, Math.max(0, gap))}px`
        const field = simulated.querySelector('input')
        if (field && field.type !== 'checkbox') field.placeholder = text[0] ?? name
        if (field?.type === 'checkbox') {
          const check = controls.find(control => control.key.toLowerCase().includes('checked'))
          if (check) field.checked = (values[check.key] ?? check.value) === 'true'
        }
      }
    }
    update()
    if (simulated || !(label === 'React' || label === 'Elements')) return
    const mount = async () => {
      const { mountRuntime } = await import('./playground-runtime')
      if (version !== epoch) return
      const stage = document.createElement('div')
      const cleanup = await mountRuntime(stage, label, code, panel.dataset.plan)
      if (!cleanup) return
      if (epoch !== version) {
        cleanup()
        return
      }
      dispose = cleanup
      apply({})
      state(preview, 'Default')
      preview.hidden = true
      alternate.replaceChildren(stage)
      alternate.hidden = false
      preview.after(alternate)
      host = alternate
      runtime = label
      apply = bindPreview(stage, controls)
      update?.()
    }
    void mount().catch(() => {
      if (version === epoch) engine.textContent = 'Shared Astro preview'
    })
  }
  const preset = (random: boolean) => {
    const panel = panels.find(item => !item.hidden)
    const mode = read(form, 'preset')
    const keys = panel?.querySelectorAll<HTMLElement>('[data-key]') ?? []
    let changed = false
    for (const field of keys) {
      const key = field.dataset.key ?? ''
      const value = field.dataset.initial ?? ''
      const kind = field.dataset.kind
      Reflect.deleteProperty(values, key)
      if (!random && mode === 'Original') continue
      if (kind === 'text' && !value.startsWith('#')) {
        if (random) values[key] = ['Preview', 'Saved', 'Draft'][Math.floor(Math.random() * 3)] ?? 'Draft'
        else if (mode === 'Compact') values[key] = value.split(' ')[0]?.slice(0, 8) ?? value
        else values[key] = `${value} — workspace settings and preferences`.slice(0, 80)
      } else if (random && kind === 'toggle') values[key] = String(value !== 'true')
      else if (random && kind === 'choice') {
        const choices = Array.from(field.querySelectorAll('input'))
          .map(input => input.value)
          .filter(option => option !== value)
        values[key] = choices[Math.floor(Math.random() * choices.length)] ?? value
      }
      if (values[key] !== undefined) changed = true
    }
    if (!changed) {
      const modes = ['Loading', 'Error', 'Focus', 'Disabled']
      if (random) pick(form, 'state', modes[Math.floor(Math.random() * modes.length)] ?? 'Focus')
      else pick(form, 'state', 'Default')
    }
    select()
  }
  form.addEventListener('input', event => {
    const input = event.target
    if (input === output) {
      copy.dataset.copyValue = output.value
      drafts.set(target(), output.value)
      status.textContent = 'Local draft · Reset to use generated code'
      return
    }
    if (!(input instanceof HTMLInputElement)) return
    if (input.name === 'target') {
      select()
      return
    }
    if (input.name === 'preset') {
      preset(false)
      return
    }
    const field = input.closest<HTMLElement>('[data-key]')
    if (field?.dataset.key) {
      values[field.dataset.key] = input.type === 'checkbox' ? String(input.checked) : input.value.slice(0, 80)
    }
    update?.()
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
  })
  form.addEventListener('reset', () => {
    const label = target()
    drafts.clear()
    if (location.hash.startsWith(sharePrefix))
      history.replaceState(history.state, '', location.pathname + location.search)
    values = {}
    requestAnimationFrame(() => {
      pick(form, 'target', label)
      select()
    })
  })
  form.querySelector('[data-shuffle]')?.addEventListener('click', () => {
    preset(true)
  })
  form.querySelector('[data-share]')?.addEventListener('click', () => {
    const query = new URLSearchParams({
      target: target(),
      state: read(form, 'state'),
      width: width(),
      preset: read(form, 'preset')
    })
    for (const [key, value] of Object.entries(values)) query.set(key, value)
    const url = new URL(location.pathname, location.origin)
    url.hash = sharePrefix + query.toString()
    history.replaceState(history.state, '', url)
    status.textContent = 'Link ready in address bar'
    void navigator.clipboard
      ?.writeText(url.href)
      .then(() => {
        status.textContent = 'Link copied · Controls only'
        return true
      })
      .catch(() => false)
  })
  example?.addEventListener('click', () => requestAnimationFrame(updateWidth))
  let opened = false
  root.addEventListener('toggle', () => {
    if (!root.open) {
      clear()
      return
    }
    if (!opened && !shared) pick(form, 'target', initial())
    opened = true
    select()
  })
  document.addEventListener('astro:before-swap', clear, { once: true })
  if (shared) {
    for (const key of ['target', 'state', 'preset']) pick(form, key, params.get(key) ?? '')
    for (const field of form.querySelectorAll<HTMLElement>('[data-key]')) {
      const key = field.dataset.key ?? ''
      const value = params.get(key)
      if (value !== null && value.length <= 80) values[key] = value
    }
    const size = params.get('width')
    if (size === 'tablet' || size === 'desktop' || size === 'phone') {
      pick(form, 'width', size.charAt(0).toUpperCase() + size.slice(1))
      example?.querySelector<HTMLElement>(`[data-playground-width="${size}"]`)?.click()
    }
    root.open = true
    requestAnimationFrame(() => {
      root.scrollIntoView({ block: 'start' })
    })
  }
}

export const initializePlaygrounds = () => {
  for (const root of document.querySelectorAll<HTMLDetailsElement>('[data-studio]')) initialize(root)
}
