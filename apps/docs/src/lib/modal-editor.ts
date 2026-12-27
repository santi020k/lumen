import { type ModalOptions, modalCode } from './modal-code'

export function bindModalEditor(dialog: HTMLDialogElement, flow: string, glass?: HTMLInputElement | null) {
  const controls = dialog.querySelector<HTMLElement>('[data-customize]')
  const source = dialog.querySelector<HTMLElement>('[data-source]')
  const heading = dialog.querySelector<HTMLElement>('[data-heading]')
  const icon = dialog.querySelector<HTMLElement>('[data-flow-icon]')
  const main = dialog.querySelector<HTMLElement>('[data-main-label]')
  const title = controls?.querySelector<HTMLInputElement>('[data-custom-title]')
  const action = controls?.querySelector<HTMLInputElement>('[data-custom-action]')
  const surface = controls?.querySelector<HTMLInputElement>('[data-custom-glass]')
  const framework = source?.querySelector<HTMLSelectElement>('select')
  const code = source?.querySelector('textarea')
  const tools = dialog.querySelector<HTMLElement>('.modal-tools')
  if (
    !controls ||
    !source ||
    !heading ||
    !icon ||
    !main ||
    !title ||
    !action ||
    !surface ||
    !framework ||
    !code ||
    !tools
  ) {
    throw new Error('Missing modal editor controls')
  }
  const tones = controls.querySelectorAll<HTMLButtonElement>('[data-tone]')
  const buttons = tools.querySelectorAll<HTMLButtonElement>('[data-panel]')
  const initialTone = icon.dataset.dialogIcon ?? 'brand'
  const layouts = controls.querySelectorAll<HTMLInputElement>('input[type=radio]')
  let tone = initialTone
  let editing = false
  const options = (): ModalOptions => {
    const layout = controls.querySelector<HTMLInputElement>('input[type=radio]:checked')?.value
    return {
      flow,
      title: title.value.trim() || title.defaultValue,
      action: action.value.trim() || action.defaultValue,
      glass: surface.checked,
      layout: layout === 'fullscreen' || layout === 'responsive' ? layout : 'centered',
      icon: icon.dataset.symbol ?? '',
      tone
    }
  }
  const refresh = () => {
    const state = options()
    dialog.classList.toggle('ui-dialog--glass', state.glass)
    dialog.dataset.surface = state.glass ? 'glass' : 'default'
    if (!editing) return
    heading.textContent = state.title
    main.textContent = state.action
    icon.dataset.dialogIcon = tone
    dialog.dataset.layout = state.layout
    dialog.classList.toggle('ui-dialog--fullscreen', state.layout === 'fullscreen')
    dialog.classList.toggle('ui-dialog--responsive', state.layout === 'responsive')
    for (const swatch of tones) swatch.setAttribute('aria-pressed', String(tone === swatch.dataset.tone))
    if (!source.hidden) code.value = modalCode(framework.value, state)
  }
  const panel = (name?: string) => {
    controls.hidden = name !== 'customize'
    source.hidden = name !== 'source'
    for (const button of buttons) button.setAttribute('aria-expanded', String(button.dataset.panel === name))
    if (name) {
      refresh()
      const body = dialog.querySelector('[data-slot=dialog-body]')
      if (body) body.scrollTop = 0
    }
  }
  for (const button of buttons)
    button.addEventListener('click', () => {
      panel(button.getAttribute('aria-expanded') === 'true' ? undefined : button.dataset.panel)
    })
  for (const swatch of tones)
    swatch.addEventListener('click', () => {
      tone = swatch.dataset.tone ?? initialTone
      refresh()
    })
  framework.addEventListener('change', refresh)
  controls.addEventListener('input', refresh)
  controls.querySelector('[data-reset-modal]')?.addEventListener('click', () => {
    tone = initialTone
    surface.checked = Boolean(glass?.checked)
    title.value = title.defaultValue
    action.value = action.defaultValue
    for (const radio of layouts) radio.checked = radio.defaultChecked
    refresh()
  })
  const syncGlass = () => {
    surface.checked = Boolean(glass?.checked)
    refresh()
  }
  glass?.addEventListener('change', syncGlass)
  syncGlass()
  return (available: boolean) => {
    editing = available
    tools.hidden = !available
    panel()
    refresh()
  }
}
