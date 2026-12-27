// @vitest-environment jsdom

import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { useForm } from 'react-hook-form'

import { expect, test } from 'vitest'

import { LumenAmountFieldController } from './components.js'

const Fixture = ({ saved, onBlur }: { saved: string[]; onBlur: () => void }) => {
  const { control, handleSubmit, reset } = useForm<{ amount: string }>({ defaultValues: { amount: '1234.50' } })

  return (
    <form
      noValidate
      onSubmit={event => {
        // Rethrow so an unexpected rejection still fails the test as an unhandled rejection.
        handleSubmit(values => {
          saved.push(values.amount)
        })(event).catch((error: unknown) => {
          throw error
        })
      }}
    >
      <LumenAmountFieldController
        control={control}
        name="amount"
        onBlur={onBlur}
        locale="es-CO"
        aria-label="Amount COP"
        rules={{ validate: value => /^[0-9]+(?:\.[0-9]+)?$/u.test(value) || 'Enter a complete amount.' }}
      />
      <button
        type="button"
        onClick={() => {
          reset()
        }}
      >
        Reset managed draft
      </button>
    </form>
  )
}

test('managed amount fields submit exact drafts, focus invalid controls and reset', async () => {
  const saved: string[] = []
  let blurs = 0
  const container = document.createElement('div')
  const root = createRoot(container)

  document.body.append(container)

  try {
    await act(async () => {
      root.render(
        <Fixture
          saved={saved}
          onBlur={() => {
            blurs += 1
          }}
        />
      )

      await Promise.resolve()
    })

    const form = container.querySelector('form')
    const input = container.querySelector<HTMLInputElement>('[data-ui-amount-input]')

    if (!form || !input) throw new Error('Missing managed amount form')

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

      await Promise.resolve()
    })

    expect(saved).toEqual(['1234.50'])

    await act(async () => {
      input.value = '1,'

      input.dispatchEvent(new InputEvent('input', { bubbles: true }))

      await Promise.resolve()
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

      await Promise.resolve()
    })

    expect(saved).toHaveLength(1)
    expect(document.activeElement).toBe(input)
    act(() => {
      input.blur()
    })
    expect(blurs).toBe(1)

    await act(async () => {
      container.querySelector('button')?.click()

      await Promise.resolve()
    })

    expect(input.value).toBe('1.234,50')
  } finally {
    act(() => {
      root.unmount()
    })

    container.remove()
  }
})
