// @vitest-environment jsdom
import { act, useEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { type UseFormReturn, useForm } from 'react-hook-form'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { LumenSelectController } from './components.js'

interface Values {
  role: string
}

let container: HTMLDivElement
let root: Root
let formMethods: UseFormReturn<Values> | undefined

const Fixture = ({ disabled = false }: { disabled?: boolean }) => {
  const methods = useForm<Values>({ defaultValues: { role: '' }, mode: 'onChange' })

  useEffect(() => {
    formMethods = methods
  }, [methods])

  return (
    <form>
      <LumenSelectController
        aria-label="Role"
        control={methods.control}
        disabled={disabled}
        name="role"
        options={[
          { label: 'Designer', value: 'designer' },
          { label: 'Engineer', value: 'engineer' }
        ]}
        placeholder="Choose a role"
        required
        rules={{ required: 'Choose a role' }}
      />
      <output>{methods.formState.errors.role?.message}</output>
    </form>
  )
}

const run = async (action: () => unknown): Promise<void> => {
  await act(async () => {
    await action()
    await new Promise<void>(resolve => setTimeout(resolve, 0))
  })
}

const element = <T extends Element>(selector: string, type: new () => T): T => {
  const result = container.querySelector(selector)

  if (!(result instanceof type)) throw new Error(`Missing ${selector}`)

  return result
}

const methods = (): UseFormReturn<Values> => {
  if (!formMethods) throw new Error('Form not rendered')

  return formMethods
}

const native = (): HTMLSelectElement => element('select[name="role"]', HTMLSelectElement)
const trigger = (): HTMLButtonElement => element('[data-ui-select-trigger]', HTMLButtonElement)
const submitted = (): FormData => new FormData(element('form', HTMLFormElement))

const chooseEngineer = async (): Promise<void> => {
  await run(() => {
    trigger().click()
  })
  await run(() => {
    element('[data-ui-select-option][data-value="engineer"]', HTMLButtonElement).click()
  })
}

const expectEmptySelection = (): void => {
  expect(methods().getValues('role')).toBe('')
  expect(native().value).toBe('')
  expect(native().selectedOptions[0]?.disabled).toBe(true)
  expect(trigger().textContent).toBe('Choose a role')
  // jsdom includes the disabled placeholder as an empty string; browsers omit it.
  // Neither environment may submit an option the person has not selected.
  expect(submitted().get('role') ?? '').toBe('')
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await run(() => {
    root.render(<Fixture />)
  })
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  formMethods = undefined
  vi.unstubAllGlobals()
})

test('an empty managed Select stays unselected and requires an explicit choice', async () => {
  expectEmptySelection()
  expect(native().validity.valueMissing).toBe(true)

  await run(() => methods().trigger('role'))
  expect(element('output', HTMLOutputElement).textContent).toBe('Choose a role')

  await chooseEngineer()
  expect(methods().getValues('role')).toBe('engineer')
  expect(submitted().get('role')).toBe('engineer')
  expect(native().validity.valid).toBe(true)
  expect(element('output', HTMLOutputElement).textContent).toBe('')
})

test.each(['form', 'field'] as const)(
  '%s reset restores the empty selection across both submission paths',
  async kind => {
    await chooseEngineer()
    expect(submitted().get('role')).toBe('engineer')

    await run(() => {
      if (kind === 'form') methods().reset()
      else methods().resetField('role')
    })

    expectEmptySelection()
    expect(native().validity.valueMissing).toBe(true)
  }
)

test('a disabled controller excludes its selected value from native and managed submission', async () => {
  await chooseEngineer()
  await run(() => {
    root.render(<Fixture disabled />)
  })

  expect(native().disabled).toBe(true)
  expect(trigger().disabled).toBe(true)
  expect(submitted().has('role')).toBe(false)

  const onValid = vi.fn<(values: Values) => void>()
  const onInvalid = vi.fn()

  await run(() => methods().handleSubmit(onValid, onInvalid)())
  expect(onInvalid).not.toHaveBeenCalled()
  expect(onValid).toHaveBeenCalledTimes(1)
  expect(onValid.mock.calls[0]?.[0].role).toBeUndefined()

  await run(() => {
    root.render(<Fixture />)
  })
  expect(methods().getValues('role')).toBe('engineer')
  expect(submitted().get('role')).toBe('engineer')
})
