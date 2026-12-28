import { bindModalEditor } from './modal-editor'

const outcomes: Record<string, string> = {
  delete: 'Harbor is still intact. No data was removed.',
  login: 'The demo session is complete.',
  share: 'Viewer access previewed. No invitation was sent.',
  settings: 'These choices last until you leave the page.',
  setup: 'Your demo workspace is ready.'
}

export function bindModalStudio(root: HTMLElement) {
  if (root.dataset.ready) return
  root.dataset.ready = 'true'
  const frameworks = root.querySelectorAll<HTMLSelectElement>('select[data-framework]')
  for (const select of frameworks) {
    select.addEventListener('change', event => {
      if (!event.bubbles) return
      for (const other of frameworks) {
        if (other.value === select.value) continue
        other.value = select.value
        other.dispatchEvent(new Event('change'))
      }
    })
  }
  const glass = root.querySelector<HTMLInputElement>('[data-glass]')
  const failure = root.querySelector<HTMLInputElement>('[data-failure]')
  for (const dialog of root.querySelectorAll<HTMLDialogElement>('dialog[data-flow]')) {
    const flow = dialog.dataset.flow
    if (!flow || !Object.hasOwn(outcomes, flow)) continue
    const get = (selector: string) => {
      const element = dialog.querySelector<HTMLElement>(selector)
      if (!element) throw new Error(`Missing modal control: ${selector}`)
      return element
    }
    const getButton = (selector: string) => {
      const element = get(selector)
      if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected a button: ${selector}`)
      return element
    }
    const getInput = (selector: string) => {
      const element = get(selector)
      if (!(element instanceof HTMLInputElement)) throw new Error(`Expected an input: ${selector}`)
      return element
    }
    const edit = bindModalEditor(dialog, flow, glass)
    const heading = get('[data-heading]')
    const icon = get('[data-flow-icon]')
    const check = get('[data-complete-icon]')
    const tone = icon.dataset.dialogIcon ?? 'brand'
    const title = heading.textContent
    const primary = getButton('[data-primary]')
    const secondary = getButton('[data-secondary]')
    const body = get('[data-slot="dialog-body"]')
    const error = get('[data-error]')
    const progress = get('[data-progress]')
    const screens = [...body.querySelectorAll<HTMLElement>('[data-screen]')]
    const multi = screens.length === 3
    const switches = [...body.querySelectorAll<HTMLInputElement>('[data-screen] input[type=checkbox]')]
    let step = 0
    let timer: number | undefined
    let failed = false
    const resize = (update: () => void, direction = 1) => {
      const height = dialog.offsetHeight
      update()
      if (
        !dialog.open ||
        dialog.closest('[data-ui-motion="reduce"]') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return
      const timing = { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }
      dialog.animate([{ height: `${height}px` }, { height: `${dialog.offsetHeight}px` }], timing)
      body.animate(
        [
          { opacity: 0, translate: `${direction * 12}px 0` },
          { opacity: 1, translate: '0 0' }
        ],
        timing
      )
    }
    const show = (next: number) => {
      const direction = next < step ? -1 : 1
      step = next
      resize(() => {
        error.textContent = ''
        for (const screen of screens) screen.hidden = screen.dataset.screen !== String(next)
        heading.textContent = get(`[data-screen="${next}"]`).dataset.title ?? title
        secondary.hidden = next === 2
        primary.hidden = next === 2
        get('[data-done]').hidden = next !== 2
        icon.hidden = next === 2
        check.hidden = next !== 2
        if (next === 2) {
          delete icon.dataset.dialogIcon
          check.dataset.dialogIcon = 'success'
        } else {
          delete check.dataset.dialogIcon
          icon.dataset.dialogIcon = tone
        }
        get('[data-back-label]').textContent = next === 1 ? 'Back' : 'Cancel'
        get('[data-main-label]').textContent = next === 0 && multi ? 'Continue' : (primary.dataset.action ?? '')
        edit(next === 0)
        body.scrollTop = 0
      }, direction)
      if (dialog.open) heading.closest('h2')?.focus({ preventScroll: true })
    }
    const pending = (busy: boolean) => {
      progress.hidden = !busy
      get('[data-main-label]').hidden = busy
      primary.setAttribute('aria-busy', String(busy))
      primary.setAttribute('aria-disabled', String(busy))
      for (const screen of screens) screen.inert = busy
      secondary.disabled = busy
    }
    const advance = () => {
      if (timer !== undefined) return
      if (step === 2) return
      const input = body.querySelector<HTMLInputElement>('[data-screen]:not([hidden]) input:not([type=checkbox])')
      if (
        input &&
        (!input.value.trim() || !input.validity.valid || (flow === 'login' && step === 1 && input.value !== '123456'))
      ) {
        if (input.type === 'email') {
          error.textContent = 'Enter a valid email address.'
        } else if (step === 1) {
          error.textContent = 'Try the sample code 123456.'
        } else {
          error.textContent = 'Enter a workspace name.'
        }
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', error.id)
        input.focus()
        return
      }
      error.textContent = ''
      if (multi && step === 0) {
        if (flow === 'setup') get('[data-workspace]').textContent = `Add to ${input?.value.trim()}`
        show(1)
        return
      }
      edit(false)
      pending(true)
      timer = window.setTimeout(() => {
        timer = undefined
        pending(false)
        if (!dialog.open) return
        if (failure?.checked && !failed) {
          failed = true
          error.textContent = 'Simulated connection error. Your changes are safe.'
          get('[data-main-label]').textContent = 'Try again'
          body.scrollTop = body.scrollHeight
          return
        }
        if (flow === 'settings') for (const toggle of switches) toggle.defaultChecked = toggle.checked
        const count = switches.filter(toggle => toggle.checked).length
        get('[data-outcome]').textContent =
          flow === 'setup'
            ? `${getInput('#workspace-title').value.trim()} · ${count} starter ${count === 1 ? 'item' : 'items'}`
            : (outcomes[flow] ?? '')
        show(2)
      }, 700)
    }
    get('[data-done]').addEventListener('click', () => {
      dialog.close()
    })
    primary.addEventListener('click', advance)
    secondary.addEventListener('click', () => {
      if (step === 1) show(0)
      else dialog.close()
    })
    body.addEventListener('input', event => {
      if (!(event.target instanceof HTMLElement) || !event.target.closest('[data-screen]')) return
      if (event.target instanceof HTMLInputElement) {
        event.target.removeAttribute('aria-invalid')
        event.target.removeAttribute('aria-describedby')
      }
      error.textContent = ''
    })
    body.addEventListener('keydown', event => {
      if (
        event.key === 'Enter' &&
        !event.isComposing &&
        event.target instanceof HTMLInputElement &&
        event.target.closest('[data-screen]') &&
        event.target.type !== 'checkbox'
      )
        advance()
    })
    dialog.addEventListener('close', () => {
      clearTimeout(timer)
      timer = undefined
    })
    root.querySelector(`[data-launch="${flow}"]`)?.addEventListener(
      'click',
      () => {
        pending(false)
        failed = false
        for (const input of dialog.querySelectorAll<HTMLInputElement>('[data-screen] input')) {
          input.value = input.defaultValue
          input.checked = input.defaultChecked
          input.removeAttribute('aria-invalid')
          input.removeAttribute('aria-describedby')
        }
        show(0)
      },
      { capture: true }
    )
  }
}
