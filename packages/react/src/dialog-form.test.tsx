// @vitest-environment jsdom
import type { LumenFormErrorInput } from '@santi020k/lumen-core'
import { act, createElement as h, type ReactNode, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  AlertDialog,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  type DialogFormProps,
  DialogHeader,
  DialogTitle,
  ErrorSummary
} from './components.js'

let container: HTMLDivElement
let root: Root
let opener: HTMLButtonElement
const nativeShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const nativeClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')

const flush = async (): Promise<void> => {
  await act(async () => {
    for (let index = 0; index < 6; index++) await Promise.resolve()
  })
}

const render = async (content: ReactNode): Promise<void> => {
  act(() => {
    root.render(content)
  })

  await flush()
}

const query = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const element = container.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const button = (name: string): HTMLButtonElement => {
  const match = [...container.querySelectorAll('button')].find(candidate => candidate.textContent?.trim() === name)

  if (!match) throw new Error(`Expected a ${name} button`)

  return match
}

const submit = async (form: HTMLFormElement): Promise<void> => {
  act(() => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })

  await flush()
}

interface Deferred {
  promise: Promise<LumenFormErrorInput>
  resolve: (value: LumenFormErrorInput) => void
}

const deferred = (): Deferred => {
  let resolve: (value: LumenFormErrorInput) => void = () => undefined

  const promise = new Promise<LumenFormErrorInput>(_resolve => {
    resolve = _resolve
  })

  return { promise, resolve }
}

interface TaskOptions {
  alert?: boolean
  form?: Partial<DialogFormProps>
  onOpenChange?: (open: boolean) => void
}

const taskForm = (form: Partial<DialogFormProps>) => (
  <DialogForm {...form}>
    {({ errors, pending }) => (
      <>
        <DialogHeader>
          <DialogTitle id="rename-title">Rename project</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <ErrorSummary errors={errors} heading="Check these fields" id="rename-errors" />
          <label htmlFor="name">Project name</label>
          <input data-error-required="Enter a project name." defaultValue="Docs" id="name" name="name" required />
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button loading={pending} type="submit">
            Rename
          </Button>
        </DialogFooter>
      </>
    )}
  </DialogForm>
)

const task = ({ alert = false, form = {}, onOpenChange = () => undefined }: TaskOptions) => {
  const surface = { 'aria-labelledby': 'rename-title', onOpenChange, open: true }

  return alert ? h(AlertDialog, surface, taskForm(form)) : h(Dialog, surface, taskForm(form))
}

// Owns the open state, so closing unmounts nothing and the dialog's focus return runs.
const StatefulTask = ({ form }: { form: Partial<DialogFormProps> }) => {
  const [open, setOpen] = useState(true)

  return h(Dialog, { 'aria-labelledby': 'rename-title', onOpenChange: setOpen, open }, taskForm(form))
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
  })

  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function close(this: HTMLDialogElement) {
      this.removeAttribute('open')

      this.dispatchEvent(new Event('close'))
    }
  })

  container = document.createElement('div')

  opener = document.createElement('button')

  opener.textContent = 'Rename project'

  document.body.append(opener, container)

  opener.focus()

  root = createRoot(container)
})

afterEach(async () => {
  act(() => {
    root.unmount()
  })

  await flush()

  container.remove()

  opener.remove()

  if (nativeShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', nativeShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')

  if (nativeClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', nativeClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')

  vi.restoreAllMocks()

  vi.unstubAllGlobals()
})

describe('DialogForm', () => {
  it('renders the dialog form contract', async () => {
    await render(task({}))

    const form = query('form', HTMLFormElement)

    expect(form.className).toBe('ui-form ui-dialog-form')
    expect(form.dataset.slot).toBe('dialog-form')
    expect(form.hasAttribute('data-ui-dialog-form')).toBe(true)
    expect(form.dataset.uiOwner).toBe('react')
    expect(form.dataset.status).toBe('idle')
    expect(form.getAttribute('method')).toBe('dialog')
    expect(form.noValidate).toBe(true)
  })

  it('fills the summary with client errors and focuses the first invalid control', async () => {
    const submitRequest = vi.fn(() => Promise.resolve(undefined))

    await render(task({ form: { submit: submitRequest } }))

    const input = query('#name', HTMLInputElement)

    act(() => {
      input.value = ''
    })

    await submit(query('form', HTMLFormElement))

    expect(submitRequest).not.toHaveBeenCalled()
    expect(query('[data-ui-error-summary]', HTMLElement).hidden).toBe(false)
    expect(query('[data-ui-error-summary] a', HTMLAnchorElement).textContent).toBe('Enter a project name.')
    expect(query('form', HTMLFormElement).dataset.status).toBe('error')
    expect(document.activeElement).toBe(input)
  })

  it('blocks Escape, outside presses and DialogClose while pending', async () => {
    const request = deferred()
    const onOpenChange = vi.fn()

    await render(task({ form: { submit: () => request.promise }, onOpenChange }))

    const dialog = query('dialog', HTMLDialogElement)
    const form = query('form', HTMLFormElement)

    await submit(form)

    expect(dialog.hasAttribute('data-dismiss-locked')).toBe(true)
    expect(form.dataset.status).toBe('submitting')
    expect(form.getAttribute('aria-busy')).toBe('true')
    expect(button('Cancel').disabled).toBe(true)
    expect(button('Rename').getAttribute('aria-busy')).toBe('true')

    const escapeEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

    act(() => {
      query('#name', HTMLInputElement).dispatchEvent(escapeEvent)
    })

    expect(escapeEvent.defaultPrevented).toBe(true)

    act(() => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    })

    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 200))

    act(() => {
      dialog.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 50, clientY: 50 }))

      dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50, detail: 1 }))
    })

    expect(onOpenChange).not.toHaveBeenCalled()
    expect(dialog.open).toBe(true)

    act(() => {
      request.resolve(undefined)
    })

    await flush()

    expect(dialog.hasAttribute('data-dismiss-locked')).toBe(false)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('keeps values, shows returned errors and focuses the field, then closes on success', async () => {
    let result: LumenFormErrorInput = [{ controlId: 'name', message: 'That name is taken.', name: 'name' }]
    const onSuccess = vi.fn()
    const onOpenChange = vi.fn()
    const values: (FormDataEntryValue | null)[] = []

    await render(
      task({
        form: {
          onSuccess,
          submit: formValues => {
            values.push(formValues.get('name'))

            return Promise.resolve(result)
          }
        },
        onOpenChange
      })
    )

    const form = query('form', HTMLFormElement)
    const input = query('#name', HTMLInputElement)

    await submit(form)

    expect(values).toEqual(['Docs'])
    expect(container.textContent).toContain('That name is taken.')
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('Docs')
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()

    result = undefined

    await submit(form)

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(container.textContent).not.toContain('That name is taken.')
  })

  it('shows the failure message when submit throws and keeps the dialog open', async () => {
    const onOpenChange = vi.fn()

    await render(
      task({
        form: { failureMessage: 'The project was not renamed.', submit: () => Promise.reject(new Error('offline')) },
        onOpenChange
      })
    )

    await submit(query('form', HTMLFormElement))

    expect(query('[data-ui-error-summary]', HTMLElement).textContent).toContain('The project was not renamed.')
    expect(document.activeElement).toBe(query('[data-ui-error-summary]', HTMLElement))
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(query('dialog', HTMLDialogElement).hasAttribute('data-dismiss-locked')).toBe(false)
  })

  it('clears errors when the dialog closes', async () => {
    await render(h(StatefulTask, { form: { submit: () => Promise.resolve({ form: ['Try again later.'] }) } }))

    await submit(query('form', HTMLFormElement))

    expect(container.textContent).toContain('Try again later.')
    expect(query('form', HTMLFormElement).dataset.status).toBe('error')

    act(() => {
      button('Cancel').click()
    })

    await flush()

    expect(query('dialog', HTMLDialogElement).open).toBe(false)
    expect(container.textContent).not.toContain('Try again later.')
    expect(query('form', HTMLFormElement).dataset.status).toBe('idle')
  })

  it('returns focus to the opener after a successful submit', async () => {
    const onSuccess = vi.fn()

    await render(h(StatefulTask, { form: { onSuccess, submit: () => Promise.resolve(undefined) } }))

    query('#name', HTMLInputElement).focus()

    await submit(query('form', HTMLFormElement))

    expect(query('dialog', HTMLDialogElement).open).toBe(false)
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(opener)
  })

  it('closes an AlertDialog natively on success', async () => {
    const onOpenChange = vi.fn()

    await render(task({ alert: true, form: { submit: () => Promise.resolve(undefined) }, onOpenChange }))

    expect(query('dialog', HTMLDialogElement).getAttribute('role')).toBe('alertdialog')

    await submit(query('form', HTMLFormElement))

    expect(query('dialog', HTMLDialogElement).open).toBe(false)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('lets a valid form without submit use native submission', async () => {
    await render(task({}))

    const event = new Event('submit', { bubbles: true, cancelable: true })

    act(() => {
      query('form', HTMLFormElement).dispatchEvent(event)
    })

    expect(event.defaultPrevented).toBe(false)
  })
})
