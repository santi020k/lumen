/** Return the next server-provided resend deadline in epoch milliseconds. */
export type RequestCode = (signal: AbortSignal) => Promise<number>

const bindings = new WeakMap<HTMLElement, () => void>()

/** Opt in from the application. No provider or endpoint is assumed. */
export const bindAuthResend = (root: HTMLElement, request: RequestCode, availableAt = 0): (() => void) => {
  const button = root.querySelector<HTMLElement>('[data-resend]')
  const label = root.querySelector<HTMLElement>('[data-resend-label]')
  const status = root.querySelector<HTMLElement>('[data-resend-status]')

  if (!button || !label || !status) throw new Error('Missing resend controls.')

  bindings.get(root)?.()
  const controller = new AbortController()
  const { signal } = controller
  const idle = label.textContent
  let pending = false
  let deadline = Number.isFinite(availableAt) ? availableAt : 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const render = (): void => {
    clearTimeout(timer)
    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))

    button.toggleAttribute('disabled', pending || remaining > 0)
    button.setAttribute('aria-busy', String(pending))
    label.textContent = remaining
      ? (root.dataset.wait ?? 'Resend in {seconds}s').split('{seconds}').join(String(remaining))
      : idle

    if (remaining) timer = setTimeout(render, Math.min(1000, deadline - Date.now()))
  }

  const resend = async (): Promise<void> => {
    if (pending || Date.now() < deadline || signal.aborted) return
    pending = true
    status.textContent = ''
    render()

    try {
      const next = await request(signal)
      if (signal.aborted) return
      if (!Number.isFinite(next)) throw new RangeError('Expected a resend deadline.')
      deadline = next
      status.textContent = root.dataset.sent ?? 'A new code was requested.'
    } catch {
      if (!signal.aborted) status.textContent = root.dataset.failed ?? 'Could not request a code. Try again.'
    } finally {
      pending = false
      if (!signal.aborted) render()
    }
  }

  const dispose = (): void => {
    if (signal.aborted) return
    controller.abort()
    clearTimeout(timer)
    bindings.delete(root)
    button.setAttribute('disabled', '')
    button.removeAttribute('aria-busy')
    label.textContent = idle
    status.textContent = ''
  }

  button.addEventListener(
    'click',
    () => {
      void resend()
    },
    { signal }
  )
  bindings.set(root, dispose)
  render()

  return dispose
}
