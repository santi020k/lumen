// @vitest-environment jsdom

import { act, type ReactElement, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import { Combobox, type ComboboxOption, type ComboboxProps } from './combobox.js'

const countries: (ComboboxOption | string)[] = [
  { label: 'Colombia', value: 'co' },
  { disabled: true, label: 'Canada', value: 'ca' },
  { label: 'Chile', value: 'cl' },
  { disabled: true, label: 'Cuba', value: 'cu' },
  'Costa Rica'
]

const mounted: { container: HTMLDivElement; root: Root }[] = []

const mount = (view: ComboboxProps | (() => ReactElement)) => {
  const container = document.createElement('div')
  const root = createRoot(container)

  document.body.append(container)

  mounted.push({ container, root })

  act(() => {
    root.render(typeof view === 'function' ? view() : <Combobox {...view} />)
  })

  const input = container.querySelector('[role="combobox"]')
  const listbox = container.querySelector('[role="listbox"]')

  if (!(input instanceof HTMLInputElement) || !(listbox instanceof HTMLElement)) {
    throw new Error('Expected Combobox input and listbox')
  }

  return { container, input, listbox, root }
}

const renderCountries = (props: Partial<ComboboxProps> = {}) =>
  mount({ label: 'Country', list: 'country-options', options: countries, ...props })

const optionsOf = (listbox: HTMLElement): HTMLButtonElement[] => [
  ...listbox.querySelectorAll<HTMLButtonElement>('[role="option"]')
]

const labelsOf = (listbox: HTMLElement): string[] => optionsOf(listbox).map(option => option.textContent)

const press = async (element: Element, key: string): Promise<KeyboardEvent> => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key })

  await act(async () => {
    element.dispatchEvent(event)

    await Promise.resolve()
  })

  return event
}

const focus = (element: HTMLElement): void => {
  act(() => {
    element.focus()
  })
}

const typeInto = (input: HTMLInputElement, value: string): void => {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

  if (!descriptor?.set) throw new Error('Expected native input value setter')

  act(() => {
    descriptor.set?.call(input, value)

    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const click = (element: Element): void => {
  act(() => {
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))

    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

const requireElement = (root: ParentNode, selector: string): HTMLElement => {
  const element = root.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const ControlledCountry = ({ changes, initial = '' }: { changes: string[]; initial?: string }) => {
  const [value, setValue] = useState(initial)

  return (
    <Combobox
      clearLabel="Clear country"
      label="Country"
      list="controlled-country"
      options={countries}
      value={value}
      onChange={event => {
        changes.push(event.currentTarget.value)

        setValue(event.currentTarget.value)
      }}
    />
  )
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  while (mounted.length > 0) {
    const entry = mounted.pop()

    if (!entry) continue

    act(() => {
      entry.root.unmount()
    })

    entry.container.remove()
  }

  vi.unstubAllGlobals()
})

describe('Combobox option objects', () => {
  it('shows labels, keeps values on the options and accepts plain strings beside objects', () => {
    const { listbox } = renderCountries()
    const options = optionsOf(listbox)

    expect(labelsOf(listbox)).toEqual(['Colombia', 'Canada', 'Chile', 'Cuba', 'Costa Rica'])
    expect(options.map(option => option.dataset.value)).toEqual(['co', 'ca', 'cl', 'cu', 'Costa Rica'])
    expect(options.map(option => option.id)).toEqual([0, 1, 2, 3, 4].map(index => `country-options-option-${index}`))
  })

  it('filters by label or value without regard to case', () => {
    const { input, listbox } = renderCountries()

    focus(input)
    typeInto(input, 'CHI')

    expect(labelsOf(listbox)).toEqual(['Chile'])

    typeInto(input, ' Cu ')

    expect(labelsOf(listbox)).toEqual(['Cuba'])

    typeInto(input, 'cl')

    expect(labelsOf(listbox)).toEqual(['Chile'])

    typeInto(input, 'rica')

    expect(labelsOf(listbox)).toEqual(['Costa Rica'])
  })

  it('writes the chosen option value from the keyboard and from a click', async () => {
    const { input, listbox } = renderCountries()

    focus(input)

    await press(input, 'ArrowDown')

    expect(input.getAttribute('aria-activedescendant')).toBe('country-options-option-0')

    const enter = await press(input, 'Enter')

    expect(enter.defaultPrevented).toBe(true)
    expect(input.value).toBe('co')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(input)

    typeInto(input, 'chi')

    const chile = optionsOf(listbox)[0]

    if (!chile) throw new Error('Expected Chile')

    click(chile)

    expect(input.value).toBe('cl')
    expect(listbox.hidden).toBe(true)
  })

  it('notifies a controlled consumer with the option value', async () => {
    const changes: string[] = []
    const { input } = mount(() => <ControlledCountry changes={changes} />)

    focus(input)

    await press(input, 'ArrowUp')
    await press(input, 'Enter')

    expect(input.value).toBe('Costa Rica')
    expect(changes).toEqual(['Costa Rica'])
  })
})

describe('Combobox disabled options', () => {
  it('marks disabled options and skips them while navigating in both directions', async () => {
    const { input, listbox } = renderCountries()
    const options = optionsOf(listbox)

    expect(options.map(option => option.getAttribute('aria-disabled'))).toEqual([null, 'true', null, 'true', null])

    focus(input)

    const visited: (string | null)[] = []

    for (let step = 0; step < 4; step += 1) {
      await press(input, 'ArrowDown')

      visited.push(input.getAttribute('aria-activedescendant'))
    }

    expect(visited).toEqual([0, 2, 4, 0].map(index => `country-options-option-${index}`))

    await press(input, 'ArrowUp')

    expect(input.getAttribute('aria-activedescendant')).toBe('country-options-option-4')

    await press(input, 'ArrowUp')

    expect(input.getAttribute('aria-activedescendant')).toBe('country-options-option-2')
  })

  it('cannot be chosen by click or Enter', async () => {
    const onChange = vi.fn<NonNullable<ComboboxProps['onChange']>>()
    const { input, listbox } = renderCountries({ onChange })

    focus(input)

    const canada = optionsOf(listbox)[1]

    if (!canada) throw new Error('Expected Canada')

    click(canada)

    expect(input.value).toBe('')
    expect(onChange).not.toHaveBeenCalled()
    expect(listbox.hidden).toBe(false)

    typeInto(input, 'cuba')
    onChange.mockClear()

    await press(input, 'ArrowDown')

    expect(input.hasAttribute('aria-activedescendant')).toBe(false)

    const enter = await press(input, 'Enter')

    expect(enter.defaultPrevented).toBe(false)
    expect(input.value).toBe('cuba')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('drops the active option when it becomes disabled', async () => {
    const { input, root } = renderCountries()

    focus(input)

    await press(input, 'ArrowDown')

    expect(input.getAttribute('aria-activedescendant')).toBe('country-options-option-0')

    act(() => {
      root.render(
        <Combobox
          label="Country"
          list="country-options"
          options={[{ disabled: true, label: 'Colombia', value: 'co' }, 'Chile']}
        />
      )
    })

    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
  })
})

describe('Combobox clear action', () => {
  it('renders only with a label, a value and an editable field', () => {
    const withoutLabel = renderCountries({ defaultValue: 'co', list: 'without-label' })

    expect(withoutLabel.container.querySelector('[data-ui-combobox-clear]')).toBeNull()

    const blankLabel = renderCountries({ clearLabel: '  ', defaultValue: 'co', list: 'blank-label' })

    expect(blankLabel.container.querySelector('[data-ui-combobox-clear]')).toBeNull()

    const empty = renderCountries({ clearLabel: 'Clear country', list: 'empty-value' })

    expect(empty.container.querySelector('[data-ui-combobox-clear]')).toBeNull()

    const disabled = renderCountries({ clearLabel: 'Clear country', defaultValue: 'co', disabled: true, list: 'off' })

    expect(disabled.container.querySelector('[data-ui-combobox-clear]')).toBeNull()

    const readOnly = renderCountries({
      clearLabel: 'Clear country',
      defaultValue: 'co',
      list: 'locked',
      readOnly: true
    })

    expect(readOnly.container.querySelector('[data-ui-combobox-clear]')).toBeNull()

    const editable = renderCountries({ clearLabel: 'Clear country', defaultValue: 'co', list: 'editable' })
    const clear = requireElement(editable.container, '[data-ui-combobox-clear]')

    expect(clear.tagName).toBe('BUTTON')
    expect(clear.getAttribute('type')).toBe('button')
    expect(clear.getAttribute('aria-label')).toBe('Clear country')
    expect(clear.classList.contains('ui-combobox__clear')).toBe(true)
    expect(clear.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('appears once the user types and empties an uncontrolled value', () => {
    const changes: string[] = []

    const { container, input, listbox } = renderCountries({
      clearLabel: 'Clear country',
      onChange: event => {
        changes.push(event.currentTarget.value)
      }
    })

    focus(input)
    typeInto(input, 'chi')

    expect(listbox.hidden).toBe(false)

    click(requireElement(container, '[data-ui-combobox-clear]'))

    expect(input.value).toBe('')
    expect(changes).toEqual(['chi', ''])
    expect(listbox.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(input)
    expect(container.querySelector('[data-ui-combobox-clear]')).toBeNull()
  })

  it('notifies a controlled consumer and returns focus from the clear button to the input', () => {
    const changes: string[] = []
    const { container, input, listbox } = mount(() => <ControlledCountry changes={changes} initial="cl" />)
    const clear = requireElement(container, '[data-ui-combobox-clear]')

    focus(clear)

    act(() => {
      clear.click()
    })

    expect(changes).toEqual([''])
    expect(input.value).toBe('')
    expect(document.activeElement).toBe(input)
    expect(listbox.hidden).toBe(true)
    expect(container.querySelector('[data-ui-combobox-clear]')).toBeNull()
  })
})

describe('Combobox no-match message', () => {
  it('replaces the empty listbox with a polite status while a query matches nothing', () => {
    const { container, input, listbox } = renderCountries({ emptyMessage: 'No countries match' })
    const status = requireElement(container, '.ui-combobox__empty')

    expect(status.getAttribute('role')).toBe('status')
    expect(status.dataset.state).toBe('closed')
    expect(status.textContent).toBe('')
    expect(listbox.contains(status)).toBe(false)

    focus(input)
    typeInto(input, 'zz')

    expect(status.dataset.state).toBe('open')
    expect(status.textContent).toBe('No countries match')
    expect(status.querySelector('[role="option"]')).toBeNull()
    expect(optionsOf(listbox)).toHaveLength(0)
    expect(listbox.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')

    typeInto(input, 'chi')

    expect(status.dataset.state).toBe('closed')
    expect(status.textContent).toBe('')
    expect(listbox.hidden).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('true')
  })

  it('stays silent for an empty query, after Escape and while the field is read-only', async () => {
    const { container, input } = mount({ emptyMessage: 'Nothing found', label: 'Tag', list: 'tags', options: [] })
    const status = requireElement(container, '.ui-combobox__empty')

    focus(input)

    expect(status.textContent).toBe('')

    typeInto(input, 'new tag')

    expect(status.textContent).toBe('Nothing found')

    const escapeKey = await press(input, 'Escape')

    expect(escapeKey.defaultPrevented).toBe(true)
    expect(status.dataset.state).toBe('closed')
    expect(status.textContent).toBe('')

    const readOnly = mount({ emptyMessage: 'Nothing found', list: 'locked-tags', readOnly: true, value: 'zz' })
    const lockedStatus = requireElement(readOnly.container, '.ui-combobox__empty')

    focus(readOnly.input)

    expect(lockedStatus.textContent).toBe('')
  })

  it('keeps the previous empty listbox without a message', () => {
    const { container, input, listbox } = renderCountries()

    focus(input)
    typeInto(input, 'zz')

    expect(container.querySelector('[role="status"]')).toBeNull()
    expect(listbox.hidden).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('true')
  })
})

test('keeps the server markup of string options free of the new parts', () => {
  const html = renderToStaticMarkup(
    <Combobox label="Framework" list="framework-options" options={['Astro', 'React', 'Web Components']} />
  )

  expect(html).not.toContain('aria-disabled')
  expect(html).not.toContain('ui-combobox__clear')
  expect(html).not.toContain('role="status"')
  expect(html).toContain('data-value="Web Components"')
})
