export interface CaptchaCallbacks {
  onError: () => void
  onExpire: () => void
  onReady: () => void
  onVerify: (token: string) => void
}

export type CaptchaMount = (container: HTMLElement, callbacks: CaptchaCallbacks) => (() => void) | Promise<() => void>

type Status = 'expired' | 'failed' | 'loading' | 'ready' | 'verified'

const bindings = new WeakMap<HTMLElement, () => void>()

/** The application supplies the widget and verifies the submitted token on its server. */
export const bindCaptchaField = (
  root: HTMLElement,
  mount: CaptchaMount,
  onTokenChange?: (token: string | undefined) => void
): (() => void) => {
  const group = root.querySelector('fieldset[data-captcha-status]')
  const slot = root.querySelector<HTMLElement>('[data-captcha-slot]')
  const message = root.querySelector<HTMLElement>('[data-captcha-message]')
  const spinner = root.querySelector<HTMLElement>('[data-captcha-spinner]')
  const retry = root.querySelector<HTMLElement>('[data-captcha-retry]')
  const input = root.querySelector<HTMLInputElement>('input[data-captcha-token]')

  if (!group || !slot || !message || !spinner || !retry || !input) throw new Error('Incomplete captcha field.')

  bindings.get(root)?.()

  let dispose: (() => void) | undefined
  let generation = 0
  let destroyed = false

  const update = (status: Status, token = ''): void => {
    group.setAttribute('data-captcha-status', status)
    slot.setAttribute('aria-busy', String(status === 'loading'))
    spinner.hidden = status !== 'loading'
    message.textContent = status === 'ready' ? '' : (message.dataset[status] ?? '')
    retry.hidden = status !== 'failed' && status !== 'expired'

    if (input.value !== token) {
      input.value = token
      onTokenChange?.(token || undefined)
    }
  }

  const stop = (status: 'expired' | 'failed' | 'loading'): void => {
    generation += 1

    const cleanup = dispose

    dispose = undefined

    // Some widgets need their iframe to stay attached until disposal. Always clear the token.
    try {
      cleanup?.()
    } finally {
      slot.replaceChildren()
      update(status)
    }
  }

  const start = (): void => {
    stop('loading')

    const attempt = generation
    const container = root.ownerDocument.createElement('div')
    const active = (): boolean => attempt === generation && !destroyed
    const fail = (status: 'expired' | 'failed'): void => {
      if (!active()) return

      stop(status)
    }

    slot.append(container)

    const load = async (): Promise<void> => {
      const cleanup = await mount(container, {
        onError: () => {
          fail('failed')
        },
        onExpire: () => {
          fail('expired')
        },
        onReady: () => {
          if (active() && !input.value) update('ready')
        },
        onVerify: token => {
          if (!active()) return
          if (token.trim()) update('verified', token)
          else fail('failed')
        }
      })

      if (active()) dispose = cleanup
      else cleanup()
    }

    load().catch(() => {
      fail('failed')
    })
  }

  const retryAttempt = (): void => {
    if (retry.hidden) return

    slot.focus()
    start()
  }

  const form = input.form
  const reset = (event: Event): void => {
    queueMicrotask(() => {
      if (!destroyed && !event.defaultPrevented) start()
    })
  }
  const destroy = (): void => {
    if (destroyed) return
    destroyed = true
    bindings.delete(root)
    retry.removeEventListener('click', retryAttempt)
    form?.removeEventListener('reset', reset)
    stop('loading')
  }

  bindings.set(root, destroy)
  retry.addEventListener('click', retryAttempt)
  form?.addEventListener('reset', reset)
  start()

  return destroy
}
