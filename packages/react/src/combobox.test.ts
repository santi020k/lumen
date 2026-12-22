// @vitest-environment jsdom

import { act, type ComponentPropsWithoutRef, createElement, isValidElement, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, describe, expect, test as it, test, vi } from 'vitest'

import { Combobox, type ComboboxProps, usePopover } from './index.js'

const mounted: { container: HTMLDivElement; root: Root }[] = []

const requireInput = (root: ParentNode): HTMLInputElement => {
  const element = root.querySelector('[role="combobox"]')

  if (!(element instanceof HTMLInputElement)) {
    throw new Error('Expected Combobox input')
  }

  return element
}

const requireListbox = (root: ParentNode): HTMLElement => {
  const element = root.querySelector('[role="listbox"]')

  if (!(element instanceof HTMLElement)) {
    throw new Error('Expected Combobox listbox')
  }

  return element
}

const press = async (element: Element, key: string): Promise<void> => {
  await act(async () => {
    element.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key
      })
    )

    await Promise.resolve()
  })
}

const renderCombobox = (props: Partial<ComboboxProps> = {}) => {
  const container = document.createElement('div')
  const root = createRoot(container)

  document.body.append(container)

  mounted.push({ container, root })

  act(() => {
    root.render(
      createElement(Combobox, {
        label: 'Framework',
        list: 'framework-options',
        options: ['Astro', 'React', 'Web Components'],
        ...props
      })
    )
  })

  const input = requireInput(container)
  const listbox = requireListbox(container)
  const options = [...container.querySelectorAll<HTMLButtonElement>('[role="option"]')]

  return { container, root, input, listbox, options }
}

const setInputValue = (input: HTMLInputElement, value: string): void => {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

  if (!descriptor?.set) throw new Error('Expected native input value setter')

  descriptor.set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

const renderComboboxForm = (formProps: ComponentPropsWithoutRef<'form'>, props: Partial<ComboboxProps> = {}) => {
  const container = document.createElement('div')
  const root = createRoot(container)

  document.body.append(container)

  mounted.push({ container, root })

  act(() => {
    root.render(
      createElement(
        'form',
        formProps,
        createElement(Combobox, {
          label: 'Framework',
          list: 'framework-options',
          options: ['Astro', 'React', 'Web Components'],
          ...props
        })
      )
    )
  })

  const input = requireInput(container)
  const listbox = requireListbox(container)
  const form = container.querySelector('form')

  if (!(form instanceof HTMLFormElement)) throw new Error('Expected form')

  return { container, root, input, listbox, form }
}

const flushReset = async (form: HTMLFormElement): Promise<void> => {
  await act(async () => {
    form.reset()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

afterEach(() => {
  while (mounted.length > 0) {
    const entry = mounted.pop()

    if (!entry) continue

    act(() => {
      entry.root.unmount()
    })

    entry.container.remove()
  }
})

describe('Combobox', () => {
  it('uses a single native select for validation, change events and reset when requested', async () => {
    const changed = vi.fn()
    const native: { current: HTMLSelectElement | null } = { current: null }
    const { form, input } = renderComboboxForm(
      {},
      {
        commitExact: true,
        mode: 'select',
        name: 'region',
        required: true,
        nativeSelect: {
          id: 'region',
          ref: native,
          onChange: event => {
            changed(event.currentTarget.value)
          }
        },
        options: [
          { label: 'Bogotá', value: 'bog' },
          { disabled: true, label: 'Lima', value: 'lim' }
        ]
      }
    )

    expect(native.current).toBe(form.elements.namedItem('region'))
    expect(native.current?.validity.valueMissing).toBe(true)
    act(() => {
      form.reportValidity()
    })
    expect(document.activeElement).toBe(input)
    act(() => {
      setInputValue(input, 'Bogotá')
    })
    await press(input, 'Enter')
    expect(changed).toHaveBeenCalledExactlyOnceWith('bog')
    expect(new FormData(form).getAll('region')).toEqual(['bog'])
    expect(form.checkValidity()).toBe(true)
    await flushReset(form)
    expect(native.current?.value).toBe('')
    expect(input.value).toBe('')
  })

  it('reserves one native placeholder even when an empty option follows a regular choice', async () => {
    const changed = vi.fn()
    const { form, input } = renderComboboxForm(
      {},
      {
        name: 'region',
        mode: 'select',
        nativeSelect: {},
        required: true,
        options: [
          { label: 'Bogotá', value: 'bog' },
          { label: 'None', value: '' }
        ],
        clearLabel: 'Clear',
        onValueChange: changed
      }
    )
    const select = form.querySelector('select')
    if (!select) throw new Error('Missing native select')

    expect(input.closest('[data-ui-combobox]')?.getAttribute('data-ui-owner')).toBe('react')
    expect(Array.from(select.options, option => option.value)).toEqual(['', 'bog'])
    expect(select.validity.valueMissing).toBe(true)

    act(() => {
      input.focus()
    })
    await press(input, 'ArrowDown')
    await press(input, 'Enter')
    expect(changed).toHaveBeenCalledExactlyOnceWith('bog')
    expect(input.value).toBe('Bogotá')
    expect(select.validity.valid).toBe(true)
    expect(new FormData(form).getAll('region')).toEqual(['bog'])

    const clear = form.querySelector<HTMLButtonElement>('[data-ui-combobox-clear]')
    if (!clear) throw new Error('Missing clear button')
    act(() => {
      clear.click()
    })
    expect(input.value).toBe('')
    expect(select.validity.valueMissing).toBe(true)
    expect(new FormData(form).getAll('region')).toEqual([''])
    await flushReset(form)
    expect(select.validity.valueMissing).toBe(true)
  })

  it('uses the first enabled duplicate for the listbox, native selection and form reset', async () => {
    const { form, input, listbox } = renderComboboxForm(
      {},
      {
        name: 'city',
        mode: 'select',
        nativeSelect: {},
        required: true,
        defaultValue: 'bog',
        options: [
          { label: 'Unavailable', value: 'bog', disabled: true },
          'London',
          { label: 'Bogotá', value: 'bog' },
          { label: 'Another Bogotá', value: 'bog' }
        ]
      }
    )
    const select = form.querySelector('select')
    if (!select) throw new Error('Missing native select')

    expect(Array.from(listbox.children, option => option.textContent)).toEqual(['Bogotá', 'London'])
    expect(Array.from(select.options, option => option.value)).toEqual(['', 'bog', 'London'])
    expect(input.value).toBe('Bogotá')
    expect(new FormData(form).getAll('city')).toEqual(['bog'])

    act(() => {
      input.focus()
    })
    await press(input, 'ArrowUp')
    await press(input, 'Enter')
    expect(new FormData(form).getAll('city')).toEqual(['London'])
    await flushReset(form)
    expect(input.value).toBe('Bogotá')
    expect(select.selectedOptions[0]?.disabled).toBe(false)
    expect(select.validity.valid).toBe(true)
    expect(new FormData(form).getAll('city')).toEqual(['bog'])
  })

  it('rejects a native change to a disabled value without reporting a selection', () => {
    const changed = vi.fn()
    const nativeChanged = vi.fn()
    const { form, input } = renderComboboxForm(
      {},
      {
        name: 'city',
        mode: 'select',
        nativeSelect: { onChange: nativeChanged },
        onValueChange: changed,
        defaultValue: 'London',
        options: [
          'London',
          { label: 'Lima', value: 'lim', disabled: true },
          { label: 'Another Lima', value: 'lim', disabled: true }
        ]
      }
    )
    const select = form.querySelector('select')
    if (!select) throw new Error('Missing native select')

    expect(Array.from(select.options, option => option.label)).toEqual(['', 'London', 'Lima'])
    act(() => {
      select.value = 'lim'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(select.value).toBe('London')
    expect(input.value).toBe('London')
    expect(new FormData(form).getAll('city')).toEqual(['London'])
    expect(changed).not.toHaveBeenCalled()
    expect(nativeChanged).not.toHaveBeenCalled()
  })

  it.each(['disabled', 'removed'])('keeps a %s choice out of the submitted value even after reset', async state => {
    const props: ComboboxProps = {
      list: 'cities',
      name: 'city',
      label: 'City',
      mode: 'select',
      nativeSelect: {},
      required: true,
      defaultValue: 'lima',
      options: [{ label: 'Lima', value: 'lima' }, 'London']
    }
    const { form, input, root } = renderComboboxForm({}, props)
    const select = form.querySelector('select')
    if (!select) throw new Error('Missing native select')

    expect(input.value).toBe('Lima')
    expect(new FormData(form).get('city')).toBe('lima')
    const options = state === 'removed' ? ['London'] : [{ label: 'Lima', value: 'lima', disabled: true }, 'London']
    act(() => {
      root.render(createElement('form', {}, createElement(Combobox, { ...props, options })))
    })
    expect(input.value).toBe('')
    expect(select.validity.valueMissing).toBe(true)
    expect(new FormData(form).getAll('city')).toEqual([''])

    act(() => {
      input.focus()
    })
    await press(input, 'ArrowDown')
    await press(input, 'Enter')
    expect(new FormData(form).get('city')).toBe('London')
    await flushReset(form)
    expect(input.value).toBe('')
    expect(select.validity.valueMissing).toBe(true)
    expect(new FormData(form).getAll('city')).toEqual([''])
  })

  it('commits an enabled exact match on blur without accepting ambiguous or disabled labels', async () => {
    const changed = vi.fn()
    const { form, input } = renderComboboxForm(
      {},
      {
        name: 'city',
        mode: 'select',
        nativeSelect: {},
        commitExact: true,
        onValueChange: changed,
        options: [
          { label: 'London', value: 'lon' },
          { label: 'Lima', value: 'lim', disabled: true },
          { label: 'York', value: 'uk' },
          { label: 'York', value: 'us' }
        ]
      }
    )
    for (const query of ['Lima', 'York', '  LONDON  ']) {
      act(() => {
        input.focus()
      })
      act(() => {
        setInputValue(input, query)
      })
      act(() => {
        input.blur()
      })
    }
    expect(changed).toHaveBeenCalledExactlyOnceWith('lon')
    expect(new FormData(form).getAll('city')).toEqual(['lon'])
    await flushReset(form)
  })

  it('traverses and commits options with the shared keyboard contract', async () => {
    const { input, listbox, options } = renderCombobox()

    expect(options.map(option => option.tabIndex)).toEqual([-1, -1, -1])

    act(() => {
      input.focus()
    })

    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(listbox.hidden).toBe(false)

    await press(input, 'ArrowDown')

    expect(document.activeElement).toBe(input)
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0]?.id)

    await press(input, 'ArrowDown')

    expect(input.getAttribute('aria-activedescendant')).toBe(options[1]?.id)

    await press(input, 'ArrowDown')

    expect(input.getAttribute('aria-activedescendant')).toBe(options[2]?.id)

    await press(input, 'Enter')

    expect(input.value).toBe('Web Components')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(listbox.hidden).toBe(true)
    expect(document.activeElement).toBe(input)
  })
})

test('ignores composition and preserves ordinary editing and form submission keys', async () => {
  const { input, listbox } = renderCombobox()

  act(() => {
    input.focus()
  })
  await press(input, 'ArrowDown')
  for (const key of ['Enter', 'Escape', 'ArrowDown']) {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, isComposing: true })

    act(() => {
      input.dispatchEvent(event)
    })
    expect(event.defaultPrevented).toBe(false)
  }
  expect(input.value).toBe('')
  expect(listbox.hidden).toBe(false)
  for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight']) {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key })

    act(() => {
      input.dispatchEvent(event)
    })
    expect(event.defaultPrevented).toBe(false)
  }
  await press(input, 'Escape')
  const enter = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })

  act(() => {
    input.dispatchEvent(enter)
  })
  expect(enter.defaultPrevented).toBe(false)
})

test('honors canceled navigation and readonly inputs', async () => {
  const { input } = renderCombobox({
    onKeyDown: event => {
      event.preventDefault()
    }
  })

  act(() => {
    input.focus()
  })
  await press(input, 'ArrowDown')
  expect(input.hasAttribute('aria-activedescendant')).toBe(false)
  const readonly = renderCombobox({ list: 'readonly-list', readOnly: true })

  act(() => {
    readonly.input.focus()
  })
  await press(readonly.input, 'ArrowDown')
  expect(readonly.listbox.hidden).toBe(true)
})

test('updates active descendants when options are removed or replaced', async () => {
  const { root, input } = renderCombobox()

  act(() => {
    input.focus()
  })
  await press(input, 'ArrowDown')
  act(() => {
    root.render(createElement(Combobox, { label: 'Framework', list: 'framework-options', options: [] }))
  })
  expect(input.hasAttribute('aria-activedescendant')).toBe(false)
  act(() => {
    root.render(createElement(Combobox, { label: 'Framework', list: 'framework-options', options: ['New choice'] }))
  })
  await press(input, 'ArrowDown')
  const active = document.getElementById(input.getAttribute('aria-activedescendant') ?? '')

  expect(active?.textContent).toBe('New choice')
  await press(input, 'Enter')
  expect(input.value).toBe('New choice')
})

const Controlled = ({ changes }: { changes: string[] }) => {
  const [value, setValue] = useState('')

  return createElement(Combobox, {
    list: 'controlled-list',
    options: ['Astro', 'React'],
    value,
    onChange: event => {
      changes.push(event.currentTarget.value)
      setValue(event.currentTarget.value)
    }
  })
}

test('notifies a controlled input when an option is committed', async () => {
  const changes: string[] = []
  const { root, container } = renderCombobox()

  act(() => {
    root.render(createElement(Controlled, { changes }))
  })
  const input = requireInput(container)

  act(() => {
    input.focus()
  })
  await press(input, 'ArrowDown')
  await press(input, 'Enter')
  expect(input.value).toBe('Astro')
  expect(changes).toEqual(['Astro'])
})

const Nested = () => {
  const outer = usePopover({ defaultOpen: true })
  const inner = usePopover({ defaultOpen: true })

  return createElement(
    'div',
    outer.rootProps,
    createElement('button', { ...outer.triggerProps, type: 'button' }, 'Outer'),
    createElement(
      'div',
      outer.panelProps,
      createElement(
        'div',
        inner.rootProps,
        createElement('button', { ...inner.triggerProps, type: 'button' }, 'Inner'),
        createElement('div', inner.panelProps, createElement(Combobox, { list: 'nested-list', options: ['Astro'] }))
      )
    )
  )
}

test('nested popovers leave handled Escape and text editing to the inner control', async () => {
  const { root, container } = renderCombobox()

  act(() => {
    root.render(createElement(Nested))
  })
  const input = requireInput(container)
  const triggers = [...container.querySelectorAll<HTMLButtonElement>('[data-ui-trigger]')]
  const innerTrigger = triggers[1]

  if (!innerTrigger) throw new Error('Expected inner trigger')
  act(() => {
    input.focus()
  })
  await press(input, 'Escape')
  expect(triggers.map(trigger => trigger.getAttribute('aria-expanded'))).toEqual(['true', 'true'])
  await press(input, 'Home')
  expect(document.activeElement).toBe(input)
  await press(input, 'Escape')
  expect(triggers.map(trigger => trigger.getAttribute('aria-expanded'))).toEqual(['true', 'false'])
  expect(document.activeElement).toBe(innerTrigger)
  await press(innerTrigger, 'Escape')
  expect(triggers.map(trigger => trigger.getAttribute('aria-expanded'))).toEqual(['false', 'false'])
})

test('restores the default value and closes options on an uncontrolled form reset', async () => {
  const { input, listbox, form } = renderComboboxForm({}, { defaultValue: 'React' })

  act(() => {
    input.focus()
  })
  await press(input, 'ArrowDown')
  act(() => {
    setInputValue(input, 'Web')
  })
  expect(input.value).toBe('Web')
  expect(listbox.hidden).toBe(false)
  await flushReset(form)
  expect(input.value).toBe('React')
  expect(listbox.hidden).toBe(true)
  expect(input.hasAttribute('aria-activedescendant')).toBe(false)
})

test('honors a cancelled reset and keeps the edited uncontrolled value', async () => {
  const cancelReset: ComponentPropsWithoutRef<'form'>['onReset'] = event => {
    event.preventDefault()
  }
  const { input, form } = renderComboboxForm({ onReset: cancelReset }, { defaultValue: 'React' })

  act(() => {
    setInputValue(input, 'Web Components')
  })
  expect(input.value).toBe('Web Components')
  await flushReset(form)
  expect(input.value).toBe('Web Components')
})

test('preserves a controlled value and does not emit onChange when the form resets', async () => {
  const onChange = vi.fn<NonNullable<ComboboxProps['onChange']>>()
  const { input, form, listbox } = renderComboboxForm({}, { value: 'React', onChange })

  act(() => {
    input.focus()
  })
  await press(input, 'ArrowDown')
  expect(listbox.hidden).toBe(false)
  await flushReset(form)
  expect(input.value).toBe('React')
  expect(onChange).not.toHaveBeenCalled()
  expect(listbox.hidden).toBe(true)
})

test('ignores a reset scheduled before the combobox unmounts', async () => {
  const { form, root, container } = renderComboboxForm({}, { defaultValue: 'React' })

  await act(async () => {
    form.reset()
    root.render(null)
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  expect(container.childNodes).toHaveLength(0)
})

test('rebinds the reset listener when the combobox is given a different explicit form owner', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)

  document.body.append(container)
  mounted.push({ container, root })

  const renderWithOwner = (owner: string) => {
    act(() => {
      root.render(
        createElement(
          'div',
          null,
          createElement('form', { id: 'form-a' }),
          createElement('form', { id: 'form-b' }),
          createElement(Combobox, {
            defaultValue: 'React',
            form: owner,
            label: 'Framework',
            list: 'framework-options',
            options: ['Astro', 'React', 'Web Components']
          })
        )
      )
    })
  }

  renderWithOwner('form-a')

  const input = requireInput(container)
  const formA = container.querySelector('#form-a')
  const formB = container.querySelector('#form-b')

  if (!(formA instanceof HTMLFormElement) || !(formB instanceof HTMLFormElement)) {
    throw new Error('Expected both forms')
  }

  act(() => {
    setInputValue(input, 'Web Components')
  })
  expect(input.value).toBe('Web Components')

  await flushReset(formB)
  expect(input.value).toBe('Web Components')

  renderWithOwner('form-b')

  await flushReset(formA)
  expect(input.value).toBe('Web Components')

  await flushReset(formB)
  expect(input.value).toBe('React')
})

test.each([
  null,
  1,
  'options',
  {},
  ['Astro', null],
  ['Astro', 42],
  ['Astro', {}],
  new Array(2),
  ['Astro', ['React']],
  ['Astro', { label: 'React' }],
  ['Astro', { value: 'react' }],
  ['Astro', { label: 'React', value: 42 }],
  ['Astro', { label: 7, value: 'react' }],
  ['Astro', { disabled: 'yes', label: 'React', value: 'react' }]
])('fails closed on malformed decoded options: %j', options => {
  const { root, container, input } = renderCombobox()

  act(() => {
    const view: unknown = Reflect.apply(createElement, undefined, [
      Combobox,
      { list: 'framework-options', options, value: 'a' }
    ])

    if (!isValidElement(view)) throw new Error('Expected combobox')

    root.render(view)
  })
  expect(container.querySelectorAll('[role="option"]')).toHaveLength(0)
  expect(input.value).toBe('a')
})
