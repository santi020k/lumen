// @vitest-environment jsdom
import { act, Fragment, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Label, Select } from './index.js'
import { parseSelectChildren } from './select-children.js'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })

  container.remove()

  vi.unstubAllGlobals()
})

const render = (node: ReactNode): void => {
  act(() => {
    root.render(node)
  })
}

const query = (selector: string): HTMLElement => {
  const element = container.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Missing ${selector}`)

  return element
}

const trigger = (): HTMLElement => query('[data-ui-select-trigger]')

const native = (): HTMLSelectElement => {
  const element = query('[data-ui-select-native]')

  if (!(element instanceof HTMLSelectElement)) throw new Error('Missing native select')

  return element
}

const listbox = (): HTMLElement => query('[data-ui-select-list]')

const optionLabels = (): string[] =>
  [...container.querySelectorAll('[data-ui-select-option]')].map(item => item.textContent)

const click = (element: Element): MouseEvent => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })

  act(() => {
    element.dispatchEvent(event)
  })

  return event
}

test('parses option, optgroup, fragment, and implicit values like the native select', () => {
  const options = parseSelectChildren(
    <>
      <option value="">Choose a city</option>
      <option value={7}>Bogotá</option>
      <option>
        {'  Santa '}
        <span>Marta</span>
      </option>
      <option label="Short" value="long">
        A very long label
      </option>
      <optgroup disabled label="Closed">
        <option value="cali">Cali</option>
      </optgroup>
      {/* biome-ignore lint/complexity/noUselessFragments: the test covers parsing options nested inside a fragment. */}
      <Fragment>
        <option disabled value="pasto">
          Pasto
        </option>
      </Fragment>
      <hr />
      {null}
      text
    </>
  )

  expect(options).toEqual([
    { disabled: false, label: 'Choose a city', value: '' },
    { disabled: false, label: 'Bogotá', value: '7' },
    { disabled: false, label: 'Santa Marta', value: 'Santa Marta' },
    { disabled: false, label: 'Short', value: 'long' },
    { disabled: true, label: 'Cali', value: 'cali' },
    { disabled: true, label: 'Pasto', value: 'pasto' }
  ])

  expect(parseSelectChildren(null)).toEqual([])
})

test('renders declarative children in the styled listbox and keeps them in the native control', () => {
  const changes: string[] = []

  render(
    <Select aria-label="City" defaultValue="med" onValueChange={value => changes.push(value)}>
      <option value="bog">Bogotá</option>
      <optgroup label="Andes">
        <option value="med">Medellín</option>
      </optgroup>
    </Select>
  )

  expect(optionLabels()).toEqual(['Bogotá', 'Medellín'])

  expect([...native().options].map(option => option.value)).toEqual(['bog', 'med'])

  expect(trigger().textContent).toBe('Medellín')

  click(trigger())

  const bogota = query('[data-ui-select-option][data-value="bog"]')

  click(bogota)

  expect(changes).toEqual(['bog'])

  expect(native().value).toBe('bog')

  expect(trigger().textContent).toBe('Bogotá')
})

test('uses the options prop for the listbox when children are also provided', () => {
  render(
    <Select aria-label="City" options={['Lima', 'Quito']}>
      <option value="">No city</option>
    </Select>
  )

  expect(optionLabels()).toEqual(['Lima', 'Quito'])

  // The authored empty option replaces the generated placeholder option, so only one submits "".
  expect([...native().options].map(option => option.value)).toEqual(['', 'Lima', 'Quito'])
})

test('names the trigger and listbox from an associated label and follows label text updates', async () => {
  render(
    <>
      <Label htmlFor="city">Home city</Label>
      <Select id="city" options={['Lima']} />
    </>
  )

  expect(trigger().getAttribute('aria-label')).toBe('Home city')

  expect(listbox().getAttribute('aria-label')).toBe('Home city')

  await act(async () => {
    const label = query('label')

    label.textContent = 'Current city'

    await Promise.resolve()
  })

  expect(trigger().getAttribute('aria-label')).toBe('Current city')
})

test('names the trigger from a wrapping label without its own value or option text', () => {
  render(
    // biome-ignore lint/a11y/noLabelWithoutControl: the test covers naming a Select from a wrapping label.
    <label>
      Destination
      <Select defaultValue="Lima" options={['Lima', 'Quito']} />
    </label>
  )

  expect(trigger().getAttribute('aria-label')).toBe('Destination')
})

test('explicit aria-label and aria-labelledby take precedence over associated labels', () => {
  render(
    <>
      <Label htmlFor="city">Home city</Label>
      <Select aria-label="Billing city" id="city" options={['Lima']} />
    </>
  )

  expect(trigger().getAttribute('aria-label')).toBe('Billing city')

  render(
    <>
      <span id="external">External</span>
      <Label htmlFor="city">Home city</Label>
      <Select aria-labelledby="external" id="city" options={['Lima']} />
    </>
  )

  expect(trigger().hasAttribute('aria-label')).toBe(false)

  expect(trigger().getAttribute('aria-labelledby')).toBe('external')

  expect(listbox().getAttribute('aria-labelledby')).toBe('external')
})

test('leaves the trigger unnamed by labels when no label is associated', () => {
  render(<Select id="lonely" options={['Lima']} />)

  expect(trigger().hasAttribute('aria-label')).toBe(false)
})

test('clicking an associated label focuses the trigger instead of activating the native picker', () => {
  const nativeClicks: string[] = []

  render(
    <>
      <Label htmlFor="city">Home city</Label>
      <Select id="city" onClick={() => nativeClicks.push('native')} options={['Lima']} />
    </>
  )

  const event = click(query('label'))

  expect(event.defaultPrevented).toBe(true)

  expect(document.activeElement).toBe(trigger())

  expect(nativeClicks).toEqual([])

  expect(trigger().getAttribute('aria-expanded')).toBe('false')
})

test('keeps interactive label content and unrelated labels untouched', () => {
  render(
    <>
      <label htmlFor="city">
        Home city <a href="#help">Help</a>
      </label>
      <label htmlFor="other">Other</label>
      <input id="other" />
      <Select id="city" options={['Lima']} />
    </>
  )

  expect(click(query('a')).defaultPrevented).toBe(false)

  expect(click(query('label[for="other"]')).defaultPrevented).toBe(false)
})

test('label clicks on a disabled select do not focus the trigger', () => {
  render(
    <>
      <Label htmlFor="city">Home city</Label>
      <Select disabled id="city" options={['Lima']} />
    </>
  )

  click(query('label'))

  expect(document.activeElement).not.toBe(trigger())
})

test('focus that lands on the hidden native control moves to the visible trigger', () => {
  const focused: string[] = []

  render(<Select aria-label="City" onFocus={() => focused.push('native')} options={['Lima']} />)

  act(() => {
    native().focus()
  })

  expect(focused).toEqual(['native'])

  expect(document.activeElement).toBe(trigger())
})

test('synthetic focus events do not steal focus from another control', () => {
  render(
    <>
      <input id="other" />
      <Select aria-label="City" options={['Lima']} />
    </>
  )

  const other = query('#other')

  act(() => {
    other.focus()

    native().dispatchEvent(new FocusEvent('focus'))
    native().dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  })

  expect(document.activeElement).toBe(other)
})

test('shows a localizable empty message and placeholder when there are no options', () => {
  render(<Select aria-label="Town" emptyMessage="No choices" placeholder="Pick a city" />)

  expect(trigger().textContent).toBe('Pick a city')

  click(trigger())

  const empty = query('[data-ui-select-empty]')

  expect(empty.textContent).toBe('No choices')

  expect(empty.getAttribute('role')).toBe('option')

  expect(empty.getAttribute('aria-disabled')).toBe('true')

  expect(container.querySelector('[data-ui-select-option]')).toBeNull()

  render(<Select aria-label="City" />)

  expect(query('[data-ui-select-empty]').textContent).toBe('No options available')
})

test('does not render the empty message when options exist', () => {
  render(<Select aria-label="City" options={['Lima']} />)

  expect(container.querySelector('[data-ui-select-empty]')).toBeNull()
})

test('handles a very long label and many declarative options without quadratic parsing', () => {
  const longLabel = 'x'.repeat(50_000)
  const children = Array.from({ length: 2000 }, (_, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: generated option values are their indexes.
    <option key={index} value={String(index)}>{`${longLabel.slice(0, 20)} ${index}`}</option>
  ))

  const options = parseSelectChildren(
    <>
      {children}
      <option value="long">{longLabel}</option>
    </>
  )

  expect(options).toHaveLength(2001)

  expect(options.at(-1)?.label).toHaveLength(50_000)
})

const formData = (): FormData => {
  const form = container.querySelector('form')

  if (!form) throw new Error('Missing form')

  return new FormData(form)
}

// Browsers omit a selected disabled option; jsdom submits it as an empty string. Either way no option the
// person did not choose is submitted.
const submittedCity = (): string => {
  const entry = formData().get('city')

  return typeof entry === 'string' ? entry : ''
}

const expectEmptyPlaceholderSelected = (): void => {
  const [selected] = native().selectedOptions

  expect(selected?.value).toBe('')

  expect(selected?.disabled).toBe(true)

  expect(submittedCity()).toBe('')
}

test('an unselected Select submits no value instead of the first option', () => {
  render(
    <form>
      <Select aria-label="City" name="city" options={['Lima', 'Quito']} />
    </form>
  )

  expect(trigger().textContent).toBe('Select an option')

  expect(native().value).toBe('')

  expectEmptyPlaceholderSelected()

  expect(query('option[data-ui-select-placeholder]').hidden).toBe(true)

  click(trigger())

  click(query('[data-ui-select-option][data-value="Quito"]'))

  expect(formData().get('city')).toBe('Quito')

  expect(container.querySelector('option[hidden]')).toBeNull()
})

test('an unselected declarative Select submits no value and reports required as missing', () => {
  render(
    <form>
      <Select aria-label="City" name="city" required>
        <option value="lima">Lima</option>
        <option value="quito">Quito</option>
      </Select>
    </form>
  )

  expectEmptyPlaceholderSelected()

  expect(native().validity.valueMissing).toBe(true)

  click(trigger())

  click(query('[data-ui-select-option][data-value="lima"]'))

  expect(native().validity.valid).toBe(true)

  expect(formData().get('city')).toBe('lima')
})

test('an unmatched controlled value keeps the native control empty', () => {
  render(
    <form>
      <Select aria-label="City" name="city" options={['Lima']} placeholder="Pick a city" required value="Paris" />
    </form>
  )

  expect(trigger().textContent).toBe('Pick a city')

  expect(native().value).toBe('')

  expect(native().validity.valueMissing).toBe(true)

  expectEmptyPlaceholderSelected()

  expect(container.querySelectorAll('option[data-ui-select-placeholder]')).toHaveLength(1)
})

test('an explicit empty option child stays selectable and submits its empty value', () => {
  render(
    <form>
      <Select aria-label="City" name="city">
        <option value="">Any city</option>
        <option value="lima">Lima</option>
      </Select>
    </form>
  )

  expect(trigger().textContent).toBe('Any city')

  expect(container.querySelector('option[hidden]')).toBeNull()

  expect(formData().get('city')).toBe('')
})

test('a selected default value submits immediately', () => {
  render(
    <form>
      <Select aria-label="City" defaultValue="Quito" name="city" options={['Lima', 'Quito']} required />
    </form>
  )

  expect(formData().get('city')).toBe('Quito')

  expect(native().validity.valid).toBe(true)
})

test('an authored empty option with a placeholder yields a single empty native option', () => {
  render(
    <form>
      <Select aria-label="City" name="city" placeholder="Pick a city">
        <option value="">Any city</option>
        <option value="lima">Lima</option>
      </Select>
    </form>
  )

  expect([...native().options].map(option => option.value)).toEqual(['', 'lima'])
  expect(container.querySelector('option[data-ui-select-placeholder]')).toBeNull()
  expect(trigger().textContent).toBe('Any city')
  expect(formData().get('city')).toBe('')

  render(
    <form>
      <Select aria-label="City" name="city" placeholder="Pick a city">
        <option value="" />
        <option value="lima">Lima</option>
      </Select>
    </form>
  )

  expect([...native().options].map(option => option.value)).toEqual(['', 'lima'])
  expect(trigger().textContent).toBe('Pick a city')

  click(trigger())

  expect(optionLabels()).toEqual(['Pick a city', 'Lima'])

  render(<Select aria-label="City" options={[{ label: '', value: '' }, 'Lima']} placeholder="Pick a city" />)

  expect([...native().options].map(option => option.value)).toEqual(['', 'Lima'])
  expect(trigger().textContent).toBe('Pick a city')
})

test('resolves a label added after mount when the trigger receives focus', async () => {
  render(<Select id="late-city" options={['Lima']} />)

  expect(trigger().getAttribute('aria-label')).toBeNull()

  const label = document.createElement('label')

  label.htmlFor = 'late-city'

  label.textContent = 'Late city'

  container.append(label)

  act(() => {
    trigger().focus()
  })

  expect(trigger().getAttribute('aria-label')).toBe('Late city')

  await act(async () => {
    label.textContent = 'Renamed city'

    await Promise.resolve()
  })

  expect(trigger().getAttribute('aria-label')).toBe('Renamed city')
})

test('keeps the generated placeholder first when the authored empty option is not the first direct option', () => {
  render(
    <form>
      <Select aria-label="City" name="city" placeholder="Pick a city" required>
        <option value="lima">Lima</option>
        <option value="">Any city</option>
      </Select>
    </form>
  )

  expect([...native().options].map(option => option.value)).toEqual(['', 'lima', ''])
  expect(native().options[0]?.hasAttribute('data-ui-select-placeholder')).toBe(true)
  expect(native().selectedIndex).toBe(0)
  expect(native().validity.valueMissing).toBe(true)
  expect(trigger().textContent).toBe('Any city')

  render(
    <form>
      <Select aria-label="City" name="city" placeholder="Pick a city" required>
        <optgroup label="Anywhere">
          <option value="">Any city</option>
        </optgroup>
        <option value="lima">Lima</option>
      </Select>
    </form>
  )

  expect([...native().options].map(option => option.value)).toEqual(['', '', 'lima'])
  expect(native().options[0]?.hasAttribute('data-ui-select-placeholder')).toBe(true)
  expect(native().selectedIndex).toBe(0)
  expect(native().validity.valueMissing).toBe(true)
})
