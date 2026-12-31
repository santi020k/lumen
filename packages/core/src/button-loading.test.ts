// @vitest-environment jsdom
// Spanish labels provided by the host application.
// cspell:words Reintento Cancelado Guardando
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { createLumenAsyncButton, type LumenAsyncButtonState, setLumenButtonLoading } from './button-loading.js'

afterEach(() => {
  document.body.replaceChildren()
})

const renderButton = (markup: string): HTMLButtonElement => {
  document.body.innerHTML = markup

  const button = document.querySelector('button')

  if (!button) throw new Error('Expected a button')

  return button
}

const spinners = (button: HTMLElement): Element[] =>
  [...button.children].filter(child => child.classList.contains('ui-spinner'))

describe('setLumenButtonLoading', () => {
  it('applies the Button loading markup without the native disabled attribute', () => {
    const button = renderButton(
      '<button class="ui-button ui-button--default" type="button"><span class="ui-button__content">Save</span></button>'
    )

    setLumenButtonLoading(button, true)

    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.classList.contains('ui-button--loading')).toBe(true)
    expect(button.disabled).toBe(false)
    expect(button.tabIndex).toBe(0)
    expect(button.firstElementChild?.outerHTML).toBe('<span aria-hidden="true" class="ui-spinner"></span>')
    expect(button.textContent).toBe('Save')
  })

  it('keeps focus on a focused button while it loads and after it settles', () => {
    const button = renderButton(
      '<button class="ui-button" type="button"><span class="ui-button__content">Retry</span></button>'
    )

    button.focus()

    setLumenButtonLoading(button, true)

    expect(document.activeElement).toBe(button)

    setLumenButtonLoading(button, false)

    expect(document.activeElement).toBe(button)
  })

  it('clears every loading hook and restores the server-rendered idle markup', () => {
    const idle =
      '<button class="ui-button ui-button--outline" type="submit"><span class="ui-button__content">Send</span></button>'
    const button = renderButton(idle)

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, false)

    expect(button.outerHTML).toBe(idle)
  })

  it('clears a loading state rendered on the server', () => {
    const button = renderButton(
      '<button aria-busy="true" aria-disabled="true" class="ui-button ui-button--loading" type="button"><span aria-hidden="true" class="ui-spinner"></span><span class="ui-button__content">Saving</span></button>'
    )

    setLumenButtonLoading(button, false)

    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(button.classList.contains('ui-button--loading')).toBe(false)
    expect(spinners(button)).toHaveLength(0)
    expect(button.textContent).toBe('Saving')
  })

  it('is idempotent and never adds a second spinner', () => {
    const button = renderButton('<button class="ui-button" type="button">Save</button>')

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, true)

    expect(spinners(button)).toHaveLength(1)

    setLumenButtonLoading(button, false)
    setLumenButtonLoading(button, false)

    expect(spinners(button)).toHaveLength(0)
    expect(button.textContent).toBe('Save')
  })

  it('leaves an explicit native disabled attribute alone', () => {
    const button = renderButton('<button class="ui-button" disabled type="button">Save</button>')

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, false)

    expect(button.disabled).toBe(true)
  })

  it('only removes a spinner that is a direct child of the button', () => {
    const button = renderButton(
      '<button class="ui-button" type="button"><span class="ui-button__content"><span class="ui-spinner" data-own></span>Sync</span></button>'
    )

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, false)

    expect(button.querySelector('[data-own]')).not.toBeNull()
  })
})

const flush = (): Promise<void> =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

interface Deferred<T> {
  readonly promise: Promise<T>
  readonly resolve: (value: T) => void
  readonly reject: (error: unknown) => void
}

const deferred = <T>(): Deferred<T> => {
  let settle: (value: T) => void = () => undefined
  let fail: (error: unknown) => void = () => undefined

  const promise = new Promise<T>((resolve, reject) => {
    settle = resolve
    fail = reject
  })

  return { promise, resolve: settle, reject: fail }
}

const renderAsync = (): { button: HTMLButtonElement; status: HTMLElement } => {
  document.body.innerHTML =
    '<button class="ui-button" type="button"><span class="ui-button__content"><svg data-icon></svg>Save</span></button><p role="status"></p>'

  const button = document.querySelector('button')
  const status = document.querySelector<HTMLElement>('[role="status"]')

  if (!button || !status) throw new Error('Expected a button and a status region')

  return { button, status }
}

describe('createLumenAsyncButton', () => {
  it('shows loading while pending, then restores the button and announces success once', async () => {
    const { button, status } = renderAsync()
    const work = deferred<string>()
    const announce = vi.fn()
    const onSuccess = vi.fn()
    const controller = createLumenAsyncButton({
      action: () => work.promise,
      button,
      status,
      announce,
      onSuccess,
      labels: { success: value => `Saved ${value}.` }
    })

    const result = controller.run()

    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(controller.getState()).toMatchObject({ status: 'pending', pending: true, attempt: 1 })

    work.resolve('draft')

    await expect(result).resolves.toEqual({ status: 'success', value: 'draft', attempts: 1 })

    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(button.querySelector('.ui-spinner')).toBeNull()
    expect(status.textContent).toBe('Saved draft.')
    expect(announce).toHaveBeenCalledExactlyOnceWith('Saved draft.', 'success')
    expect(onSuccess).toHaveBeenCalledWith('draft')
    expect(controller.getState()).toEqual({
      status: 'success',
      pending: false,
      attempt: 1,
      error: undefined,
      message: 'Saved draft.'
    })
  })

  it('ignores duplicate presses and runs the action once', async () => {
    const { button } = renderAsync()
    const work = deferred<undefined>()
    const action = vi.fn(() => work.promise)
    const controller = createLumenAsyncButton({ action, button })

    const first = controller.run()
    const second = controller.run()

    button.click()
    button.click()

    expect(second).toBe(first)

    await flush()

    expect(action).toHaveBeenCalledOnce()

    work.resolve(undefined)

    await first

    button.click()

    await flush()

    expect(action).toHaveBeenCalledTimes(2)
  })

  it('cancels a click while pending', () => {
    const { button } = renderAsync()
    const controller = createLumenAsyncButton({ action: () => new Promise<never>(() => undefined), button })

    button.click()

    const event = new MouseEvent('click', { bubbles: true, cancelable: true })

    button.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)

    controller.dispose()
  })

  it('turns a synchronous throw into a safe error result with a localized label', async () => {
    const { button, status } = renderAsync()
    const failure = new Error('database password leaked in message')
    const onError = vi.fn()
    const controller = createLumenAsyncButton({
      action: () => {
        throw failure
      },
      button,
      status,
      onError,
      labels: { error: () => 'No se pudo guardar.' }
    })

    await expect(controller.run()).resolves.toEqual({ status: 'error', error: failure, attempts: 1 })

    expect(status.textContent).toBe('No se pudo guardar.')
    expect(status.textContent).not.toContain('password')
    expect(onError).toHaveBeenCalledWith(failure)
    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(controller.getState()).toMatchObject({ status: 'error', pending: false, error: failure })
  })

  it('uses a generic error announcement by default', async () => {
    const { status } = renderAsync()
    const controller = createLumenAsyncButton({ action: () => Promise.reject(new Error('internal')), status })

    await controller.run()

    expect(status.textContent).toBe('Something went wrong. Try again.')
  })

  it('retries rejected attempts and announces each retry', async () => {
    const { status } = renderAsync()
    const announce = vi.fn()
    let calls = 0
    const controller = createLumenAsyncButton({
      action: async ({ attempt }) => {
        calls += 1

        if (attempt < 3) throw new Error(`attempt ${attempt}`)

        return 'ok'
      },
      status,
      announce,
      retries: 2,
      labels: { retrying: (attempt, max) => `Reintento ${attempt} de ${max}.` }
    })

    await expect(controller.run()).resolves.toEqual({ status: 'success', value: 'ok', attempts: 3 })

    expect(calls).toBe(3)
    expect(announce.mock.calls).toEqual([
      ['Reintento 2 de 3.', 'retrying'],
      ['Reintento 3 de 3.', 'retrying'],
      ['Done.', 'success']
    ])
  })

  it('stops retrying when shouldRetry declines or the retry budget runs out', async () => {
    const declined = vi.fn(() => Promise.reject(new Error('declined')))
    const noRetry = createLumenAsyncButton({ action: declined, retries: 5, shouldRetry: () => false })

    await expect(noRetry.run()).resolves.toMatchObject({ status: 'error', attempts: 1 })

    expect(declined).toHaveBeenCalledOnce()

    const failing = vi.fn(() => Promise.reject(new Error('down')))
    const limited = createLumenAsyncButton({ action: failing, retries: 1 })

    await expect(limited.run()).resolves.toMatchObject({ status: 'error', attempts: 2 })

    expect(failing).toHaveBeenCalledTimes(2)
  })

  it('allows a manual retry after a failure', async () => {
    let fail = true
    const controller = createLumenAsyncButton({
      action: () => {
        if (fail) throw new Error('offline')

        return 'saved'
      }
    })

    await expect(controller.run()).resolves.toMatchObject({ status: 'error' })

    fail = false

    await expect(controller.run()).resolves.toEqual({ status: 'success', value: 'saved', attempts: 1 })
  })

  it('aborts the pending run, restores the button immediately and ignores the late result', async () => {
    const { button, status } = renderAsync()
    const work = deferred<string>()
    const onSuccess = vi.fn()
    let received: AbortSignal | undefined
    const controller = createLumenAsyncButton({
      action: ({ signal }) => {
        received = signal

        return work.promise
      },
      button,
      status,
      onSuccess,
      labels: { aborted: 'Cancelado.' }
    })

    const result = controller.run()

    await flush()

    expect(controller.abort()).toBe(true)
    expect(received?.aborted).toBe(true)
    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(status.textContent).toBe('Cancelado.')
    expect(controller.getState()).toMatchObject({ status: 'aborted', pending: false })

    work.resolve('late')

    await expect(result).resolves.toEqual({ status: 'aborted', attempts: 1 })

    expect(onSuccess).not.toHaveBeenCalled()
    expect(status.textContent).toBe('Cancelado.')
    expect(controller.abort()).toBe(false)
  })

  it('honors cancellation after the action settles but before the result is published', async () => {
    const work = deferred<string>()
    const onSuccess = vi.fn()
    const controller = createLumenAsyncButton({ action: () => work.promise, onSuccess })
    const result = controller.run()
    await flush()

    work.resolve('saved')
    await Promise.resolve()
    expect(controller.abort()).toBe(true)
    await expect(result).resolves.toEqual({ status: 'aborted', attempts: 1 })
    expect(controller.getState().status).toBe('aborted')
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('does not start work after cancellation in the first microtask', async () => {
    const action = vi.fn(() => 'saved')
    const controller = createLumenAsyncButton({ action })
    const result = controller.run()

    await Promise.resolve()
    controller.abort()
    await expect(result).resolves.toMatchObject({ status: 'aborted' })
    expect(action).not.toHaveBeenCalled()
  })

  it('aborts during a retry delay without calling the action again', async () => {
    const action = vi.fn(() => Promise.reject(new Error('busy')))
    const controller = createLumenAsyncButton({ action, retries: 3, retryDelay: 60_000 })

    const result = controller.run()

    await flush()

    controller.abort()

    await expect(result).resolves.toEqual({ status: 'aborted', attempts: 1 })

    expect(action).toHaveBeenCalledOnce()
  })

  it('ignores a rejection that arrives after an abort', async () => {
    const work = deferred<never>()
    const onError = vi.fn()
    const controller = createLumenAsyncButton({ action: () => work.promise, onError })

    const result = controller.run()

    await flush()

    controller.abort()

    work.reject(new Error('aborted fetch'))

    await expect(result).resolves.toMatchObject({ status: 'aborted' })

    expect(onError).not.toHaveBeenCalled()
  })

  it('disposes silently, removes the click listener and refuses later runs', async () => {
    const { button, status } = renderAsync()
    const action = vi.fn(() => new Promise<never>(() => undefined))
    const listener = vi.fn()
    const controller = createLumenAsyncButton({ action, button, status })

    controller.subscribe(listener)

    const pending = controller.run()

    await flush()

    controller.dispose()

    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(status.textContent).toBe('')

    await expect(pending).resolves.toMatchObject({ status: 'aborted' })

    listener.mockClear()

    button.click()

    await expect(controller.run()).resolves.toEqual({ status: 'aborted', attempts: 0 })

    await flush()

    expect(action).toHaveBeenCalledOnce()
    expect(listener).not.toHaveBeenCalled()
  })

  it('disposes when its lifetime signal aborts', async () => {
    const { button } = renderAsync()
    const lifetime = new AbortController()
    const action = vi.fn(() => 'ok')
    const controller = createLumenAsyncButton({ action, button, signal: lifetime.signal })

    lifetime.abort()

    button.click()

    await expect(controller.run()).resolves.toMatchObject({ status: 'aborted' })

    expect(action).not.toHaveBeenCalled()
  })

  it('restores the original disabled state and busy-label content', async () => {
    const { button } = renderAsync()

    button.setAttribute('aria-disabled', 'false')

    const work = deferred<undefined>()
    const controller = createLumenAsyncButton({
      action: () => work.promise,
      button,
      listen: false,
      labels: { busy: 'Guardando…' }
    })

    const result = controller.run()

    expect(button.textContent).toBe('Guardando…')
    expect(button.getAttribute('aria-disabled')).toBe('true')

    work.resolve(undefined)

    await result

    expect(button.getAttribute('aria-disabled')).toBe('false')
    expect(button.disabled).toBe(false)
    expect(button.textContent).toBe('Save')
    expect(button.querySelector('[data-icon]')).not.toBeNull()
  })

  it('returns lost focus to the button but never steals focus moved elsewhere', async () => {
    const { button } = renderAsync()
    const input = document.createElement('input')

    document.body.append(input)

    const first = deferred<undefined>()
    let work = first
    const controller = createLumenAsyncButton({ action: () => work.promise, button })

    button.focus()

    const lost = controller.run()

    button.blur()

    expect(document.activeElement).toBe(document.body)

    first.resolve(undefined)

    await lost

    expect(document.activeElement).toBe(button)

    const second = deferred<undefined>()

    work = second

    const moved = controller.run()

    input.focus()

    second.resolve(undefined)

    await moved

    expect(document.activeElement).toBe(input)
  })

  it('sets the loading attribute on an Elements lumen-button', async () => {
    document.body.innerHTML = '<lumen-button>Save</lumen-button>'

    const button = document.querySelector<HTMLElement>('lumen-button')

    if (!button) throw new Error('Expected a lumen-button')

    const work = deferred<undefined>()
    const controller = createLumenAsyncButton({ action: () => work.promise, button })

    const result = controller.run()

    expect(button.hasAttribute('loading')).toBe(true)
    expect(button.querySelector('.ui-spinner')).toBeNull()

    work.resolve(undefined)

    await result

    expect(button.hasAttribute('loading')).toBe(false)
  })

  it('works without a button through subscribe and getState, as React consumers use it', async () => {
    const snapshots: LumenAsyncButtonState[] = []
    const controller = createLumenAsyncButton({ action: async () => 42 })
    const unsubscribe = controller.subscribe(() => {
      snapshots.push(controller.getState())
    })

    expect(controller.getState()).toMatchObject({ status: 'idle', pending: false, attempt: 0 })

    await controller.run()

    expect(snapshots.map(snapshot => snapshot.status)).toEqual(['pending', 'success'])
    expect(snapshots[0]).not.toBe(snapshots[1])
    expect(Object.isFrozen(controller.getState())).toBe(true)

    unsubscribe()

    await controller.run()

    expect(snapshots).toHaveLength(2)
  })

  it('reports throwing listeners, labels and callbacks without breaking the run', async () => {
    const { button } = renderAsync()
    const onCallbackError = vi.fn()
    const controller = createLumenAsyncButton({
      action: () => 'ok',
      button,
      onCallbackError,
      announce: () => {
        throw new Error('announce')
      },
      onSuccess: () => {
        throw new Error('onSuccess')
      },
      labels: {
        success: () => {
          throw new Error('label')
        }
      }
    })

    controller.subscribe(() => {
      throw new Error('listener')
    })

    await expect(controller.run()).resolves.toMatchObject({ status: 'success', value: 'ok' })

    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(controller.getState()).toMatchObject({ status: 'success', message: '' })
    expect(
      onCallbackError.mock.calls.map(([error]: unknown[]) => (error instanceof Error ? error.message : String(error)))
    ).toEqual(expect.arrayContaining(['listener', 'label', 'onSuccess']))
  })
})
