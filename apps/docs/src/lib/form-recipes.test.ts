// @vitest-environment jsdom

import { Button, Input } from '@santi020k/lumen-react'
import { act, Fragment, createElement as h, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  type CaptchaCallbacks,
  CaptchaFieldRecipe,
  type CaptchaFieldRecipeProps
} from '../../../../packages/lumen/templates/react/captcha-field/src/lumen/captcha-field'
import {
  FormDialogRecipe,
  type FormDialogRecipeProps
} from '../../../../packages/lumen/templates/react/form-dialog/src/lumen/form-dialog'
import {
  SchemaFormRecipe,
  type SchemaFormRecipeProps,
  type SchemaFormSchema
} from '../../../../packages/lumen/templates/react/schema-form/src/lumen/schema-form'

interface ServerIssue {
  controlId: string
  message: string
  name: string
}

let container: HTMLDivElement
let root: Root

const flush = async (): Promise<void> => {
  await act(async () => {
    for (let index = 0; index < 5; index++) await Promise.resolve()
  })
}

const render = async (element: ReactElement): Promise<void> => {
  act(() => {
    root.render(element)
  })

  await flush()
}

const submit = async (form: HTMLFormElement): Promise<void> => {
  act(() => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })

  await flush()
}

const required = (selector: string): HTMLElement => {
  const element = container.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const requiredOf = <Element extends HTMLElement>(selector: string, type: new () => Element): Element => {
  const element = container.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const buttonNamed = (name: string): HTMLButtonElement | undefined =>
  [...container.querySelectorAll('button')].find(button => button.textContent === name)

const captchaLabels: CaptchaFieldRecipeProps['labels'] = {
  expired: 'Expired.',
  failed: 'Failed to load.',
  loading: 'Loading…',
  retry: 'Try again',
  verified: 'Verified.'
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
  })

  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute('open')

      this.dispatchEvent(new Event('close'))
    }
  })

  container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })

  container.remove()

  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')

  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')

  vi.unstubAllGlobals()
})

describe('SchemaFormRecipe', () => {
  const schema: SchemaFormSchema<{ email: string }> = {
    '~standard': {
      validate: async input => {
        await Promise.resolve()

        const email: unknown = typeof input === 'object' && input !== null ? Reflect.get(input, 'email') : undefined

        return typeof email === 'string' && email.includes('@')
          ? { value: { email } }
          : { issues: [{ message: 'Enter an email.', path: ['email'] }] }
      }
    }
  }

  const baseProps = {
    failureMessage: "We couldn't save.",
    label: 'Schema',
    schema,
    successMessage: 'Saved.',
    summaryHeading: 'Check these fields'
  }

  it('maps async schema issues to linked errors, then submits typed values', async () => {
    const received: string[] = []

    const props: SchemaFormRecipeProps<{ email: string }> = {
      ...baseProps,
      id: 'schema',
      submit: async values => {
        received.push(values.email)

        await Promise.resolve()
      },
      children: ({ fieldError, pending }) =>
        h(
          Fragment,
          {},
          h(Input, { id: 'schema-email', name: 'email', 'aria-label': 'Email', disabled: pending }),
          h('p', { 'data-error': '' }, fieldError('email')),
          h(Button, { type: 'submit' }, 'Save')
        )
    }

    await render(h(SchemaFormRecipe<{ email: string }>, props))

    const form = requiredOf('form', HTMLFormElement)
    const input = requiredOf('#schema-email', HTMLInputElement)

    await submit(form)

    expect(received).toEqual([])
    expect(required('[data-error]').textContent).toBe('Enter an email.')
    expect(required('[data-ui-error-summary] a').getAttribute('href')).toBe('#schema-email')
    expect(document.activeElement).toBe(input)

    input.value = 'ada@example.com'

    await submit(form)

    expect(received).toEqual(['ada@example.com'])
    expect(container.textContent).toContain('Saved.')
  })

  it('keeps values and shows the failure message when submit throws', async () => {
    const props: SchemaFormRecipeProps<{ email: string }> = {
      ...baseProps,
      id: 'schema-fail',
      submit: () => Promise.reject(new Error('offline')),
      children: () =>
        h(Input, { id: 'schema-fail-email', name: 'email', 'aria-label': 'Email', defaultValue: 'ada@example.com' })
    }

    await render(h(SchemaFormRecipe<{ email: string }>, props))

    await submit(requiredOf('form', HTMLFormElement))

    expect(container.textContent).toContain("We couldn't save.")
    expect(requiredOf('#schema-fail-email', HTMLInputElement).value).toBe('ada@example.com')
  })

  it('surfaces a rejected revalidation as a form-level error instead of an unhandled rejection', async () => {
    let calls = 0
    const onFailure = vi.fn()
    const unhandled = vi.fn()

    const rejecting: SchemaFormSchema<{ email: string }> = {
      '~standard': {
        validate: async () => {
          calls++

          await Promise.resolve()

          if (calls > 1) throw new Error('validator offline')

          return { issues: [{ message: 'Enter an email.', path: ['email'] }] }
        }
      }
    }

    const props: SchemaFormRecipeProps<{ email: string }> = {
      ...baseProps,
      id: 'schema-revalidate',
      onFailure,
      schema: rejecting,
      submit: () => Promise.resolve(undefined),
      children: () => h(Input, { id: 'schema-revalidate-email', name: 'email', 'aria-label': 'Email' })
    }

    process.on('unhandledRejection', unhandled)

    try {
      await render(h(SchemaFormRecipe<{ email: string }>, props))

      const form = requiredOf('form', HTMLFormElement)

      await submit(form)

      expect(container.textContent).toContain('Enter an email.')

      const input = requiredOf('#schema-revalidate-email', HTMLInputElement)
      const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

      act(() => {
        // The prototype setter bypasses React's value tracker, so the edit reaches onChange.
        descriptor?.set?.call(input, 'ada')

        input.dispatchEvent(new Event('input', { bubbles: true }))
      })

      await flush()

      await new Promise(resolve => {
        setTimeout(resolve, 0)
      })

      expect(calls).toBe(2)
      expect(onFailure).toHaveBeenCalledWith(expect.objectContaining({ message: 'validator offline' }))
      expect(required('[data-ui-error-summary]').textContent).toContain("We couldn't save.")
      expect(container.textContent).not.toContain('Enter an email.')
      expect(unhandled).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })
})

describe('FormDialogRecipe', () => {
  const baseProps = {
    cancelLabel: 'Cancel',
    failureMessage: 'Failed.',
    open: true,
    submitLabel: 'Rename',
    summaryHeading: 'Check these fields',
    title: 'Rename project'
  }

  it('blocks dismissal while pending, keeps the dialog open on errors, and closes on success', async () => {
    let finish: ((value: ServerIssue[] | undefined) => void) | undefined
    const onOpenChange = vi.fn()

    const props: FormDialogRecipeProps = {
      ...baseProps,
      onOpenChange,
      submit: () =>
        new Promise<ServerIssue[] | undefined>(resolve => {
          finish = resolve
        }),
      children: ({ pending }) =>
        h(Input, {
          id: 'dialog-name',
          name: 'name',
          'aria-label': 'Name',
          required: true,
          defaultValue: 'Docs',
          disabled: pending
        })
    }

    await render(h(FormDialogRecipe, props))

    const dialog = requiredOf('dialog', HTMLDialogElement)

    expect(dialog.getAttribute('aria-labelledby')).toBe(required('h2').id)

    await submit(requiredOf('form', HTMLFormElement))

    expect(buttonNamed('Cancel')?.disabled).toBe(true)
    expect(required('form').getAttribute('aria-busy')).toBe('true')

    act(() => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    })

    expect(onOpenChange).not.toHaveBeenCalled()

    act(() => {
      finish?.([{ controlId: 'dialog-name', message: 'That name is taken.', name: 'name' }])
    })

    await flush()

    expect(container.textContent).toContain('That name is taken.')
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(requiredOf('#dialog-name', HTMLInputElement).value).toBe('Docs')

    await submit(requiredOf('form', HTMLFormElement))

    act(() => {
      finish?.(undefined)
    })

    await flush()

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('renders the destructive variant as an alert dialog with a destructive action', async () => {
    const props: FormDialogRecipeProps = {
      ...baseProps,
      cancelLabel: 'Keep project',
      description: "This can't be undone.",
      onOpenChange: () => undefined,
      submit: () => Promise.resolve(undefined),
      submitLabel: 'Delete project',
      title: 'Delete project?',
      variant: 'destructive',
      children: () => null
    }

    await render(h(FormDialogRecipe, props))

    expect(required('dialog').classList.contains('ui-alert-dialog')).toBe(true)
    expect(required('dialog').getAttribute('aria-describedby')).toBe(required('[data-slot="dialog-header"] p').id)
    expect(required('button[type="submit"]').className).toContain('ui-button--destructive')
  })
})

describe('CaptchaFieldRecipe', () => {
  it('reserves space, reports loading, verified, failed and retry states, and carries the token', async () => {
    let callbacks: CaptchaCallbacks | undefined
    let mounts = 0
    const cleanup = vi.fn()
    const tokens: (string | undefined)[] = []

    const props: CaptchaFieldRecipeProps = {
      error: 'Complete the security check.',
      id: 'captcha',
      label: 'Security check',
      labels: captchaLabels,
      minBlockSize: '140px',
      mount: (_container, next) => {
        mounts++

        callbacks = next

        return cleanup
      },
      onTokenChange: token => {
        tokens.push(token)
      }
    }

    await render(h(CaptchaFieldRecipe, props))

    const group = required('fieldset')

    expect(group.style.minBlockSize).toBe('140px')
    expect(group.getAttribute('aria-labelledby')).toBe('captcha-label')
    expect(group.getAttribute('aria-describedby')).toBe('captcha-status captcha-error')
    expect(required('[role="status"]').textContent).toBe('Loading…')
    expect(required('#captcha-error').textContent).toBe('Complete the security check.')
    expect(mounts).toBe(1)

    act(() => {
      callbacks?.onReady()

      callbacks?.onVerify('token-1')
    })

    expect(requiredOf('input[type="hidden"]', HTMLInputElement).value).toBe('token-1')
    expect(required('[role="status"]').textContent).toBe('Verified.')

    act(() => {
      callbacks?.onError()
    })

    expect(requiredOf('input[type="hidden"]', HTMLInputElement).value).toBe('')
    expect(required('[role="status"]').textContent).toBe('Failed to load.')

    act(() => {
      buttonNamed('Try again')?.click()
    })

    await flush()

    expect(mounts).toBe(2)
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(tokens).toEqual(['token-1', undefined, undefined])
  })

  it('keeps the widget mounted when the parent re-renders with a new inline mount function', async () => {
    let mounts = 0
    const cleanup = vi.fn()

    const props = (): CaptchaFieldRecipeProps => ({
      id: 'captcha-inline',
      label: 'Security check',
      labels: captchaLabels,
      mount: () => {
        mounts++

        return cleanup
      }
    })

    await render(h(CaptchaFieldRecipe, props()))
    await render(h(CaptchaFieldRecipe, props()))
    await flush()

    expect(mounts).toBe(1)
    expect(cleanup).not.toHaveBeenCalled()
  })

  it('shows the failed state when mounting rejects', async () => {
    const props: CaptchaFieldRecipeProps = {
      id: 'captcha-reject',
      label: 'Security check',
      labels: captchaLabels,
      mount: () => Promise.reject(new Error('blocked'))
    }

    await render(h(CaptchaFieldRecipe, props))

    expect(required('[role="status"]').textContent).toBe('Failed to load.')
  })
})
