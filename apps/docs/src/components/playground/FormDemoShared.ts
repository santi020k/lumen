import {
  enhanceLumenForm,
  type LumenFormErrorInput,
  lumenFormSubmitEventName,
  readLumenFormSubmitDetail
} from '@santi020k/lumen-core'

// Every example form submits with method="dialog" and resolves here, so nothing leaves the page
// or reaches storage, with or without the Lumen runtime.

const LATENCY_MS = 650

/** A short pause, so the pending button state is visible like a real request. */
const settle = (ms = LATENCY_MS) => new Promise<void>(resolve => window.setTimeout(resolve, ms))

/** Writes the polite status that FormActions renders. */
export const setDemoStatus = (form: HTMLFormElement, text: string) => {
  const status = form.querySelector<HTMLElement>('[data-slot="form-actions-status"]')

  if (status && status.textContent !== text) status.textContent = text
}

export const readText = (values: FormData, name: string) => {
  const value = values.get(name)

  return typeof value === 'string' ? value.trim() : ''
}

type DemoSubmit = (values: FormData, form: HTMLFormElement) => LumenFormErrorInput | Promise<LumenFormErrorInput>

/**
 * Handles valid submits of one example form. The handler returns field errors, as a server would,
 * or undefined for success.
 */
export const onDemoSubmit = (formId: string, submit: DemoSubmit, signal: AbortSignal) => {
  document.addEventListener(
    lumenFormSubmitEventName,
    event => {
      const detail = readLumenFormSubmitDetail(event)

      if (detail?.form.id !== formId) return

      setDemoStatus(detail.form, '')

      const pending = new AbortController()

      // Changing the preview state resets the form, even during a simulated request.
      detail.form.addEventListener(
        'reset',
        () => {
          pending.abort()
        },
        { once: true, signal: pending.signal }
      )
      detail.waitUntil(
        settle().then(() => {
          if (signal.aborted || pending.signal.aborted) return

          pending.abort()

          return submit(detail.values, detail.form)
        })
      )
    },
    { signal }
  )
}

/** Runs `bind` once per page for the form with this id and drops its listeners on navigation. */
export const bindDemo = (formId: string, bind: (form: HTMLFormElement, signal: AbortSignal) => void) => {
  const start = () => {
    const form = document.getElementById(formId)

    if (!(form instanceof HTMLFormElement) || form.dataset.formDemoBound === 'true') return

    form.dataset.formDemoBound = 'true'

    const lifetime = new AbortController()

    document.addEventListener(
      'astro:before-swap',
      () => {
        lifetime.abort()
        delete form.dataset.formDemoBound
      },
      { once: true }
    )

    // The submit detail is held by the core module that enhanced the form. Use that same
    // module here even when the docs runtime loads a separate copy in another chunk.
    enhanceLumenForm(form)
    bind(form, lifetime.signal)
  }

  start()
  document.addEventListener('astro:page-load', start)
}
