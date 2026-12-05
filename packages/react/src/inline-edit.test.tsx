// @vitest-environment jsdom
import { act, type ReactElement } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { InlineEdit, type InlineEditChangeDetails } from './inline-edit.js'

type ValueChange = (value: string, details: InlineEditChangeDetails) => void

let container: HTMLDivElement
let root: ReturnType<typeof createRoot> | undefined

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
})

afterEach(() => {
  act(() => {
    root?.unmount()
  })
  root = undefined
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const render = (element: ReactElement): void => {
  const current = root ?? createRoot(container)

  root = current

  act(() => {
    current.render(element)
  })
}

const part = (slot: string): HTMLElement => {
  const element = container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)

  if (!element) throw new Error(`Expected ${slot}`)

  return element
}

const button = (slot: string): HTMLButtonElement => {
  const element = part(slot)

  if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected ${slot} to be a button`)

  return element
}

const control = (): HTMLInputElement | HTMLTextAreaElement => {
  const element = part('inline-edit-control')

  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) return element

  throw new Error('Expected a text control')
}

const trigger = (): HTMLButtonElement => button('inline-edit-trigger')

const click = (element: HTMLElement): void => {
  act(() => {
    element.click()
  })
}

// Calls the native setter so React sees the change, as typing would.
const type = (target: HTMLInputElement | HTMLTextAreaElement, value: string): void => {
  const prototype = target instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype

  act(() => {
    Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(target, value)
    target.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const press = (target: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  act(() => {
    target.dispatchEvent(event)
  })

  return event
}

test('server markup shows the value as text, and hydration reveals Edit', () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const element = <InlineEdit defaultValue="Ada Lovelace" label="Display name" name="displayName" />

  container.innerHTML = renderToString(element)

  expect(part('inline-edit').dataset.state).toBe('reading')
  expect(part('inline-edit-value').textContent).toBe('Ada Lovelace')
  expect(trigger().hidden).toBe(true)
  expect(part('inline-edit-editor').hidden).toBe(true)
  expect(part('inline-edit-error').hidden).toBe(true)
  expect(control().value).toBe('Ada Lovelace')

  let hydrated: ReturnType<typeof hydrateRoot> | undefined

  act(() => {
    hydrated = hydrateRoot(container, element)
  })

  expect(errors).not.toHaveBeenCalled()
  expect(trigger().hidden).toBe(false)
  expect(trigger().textContent).toBe('Edit Display name')

  act(() => {
    hydrated?.unmount()
  })
})

test('renders the read view, the labelled editor, and the status region', () => {
  render(
    <InlineEdit
      className="profile-name"
      data-testid="name"
      defaultValue="Ada"
      label="Display name"
      maxLength={40}
      name="displayName"
      pattern="[A-Za-z ]+"
      placeholder="Add a name"
      required
    />
  )

  const inlineEdit = part('inline-edit')

  expect(inlineEdit.className).toBe('ui-inline-edit profile-name')
  expect(inlineEdit.dataset.testid).toBe('name')
  expect(inlineEdit.dataset.uiOwner).toBe('react')
  expect(inlineEdit.dataset.state).toBe('reading')
  expect(inlineEdit.hasAttribute('data-ui-inline-edit')).toBe(true)

  const value = part('inline-edit-value')

  expect(value.tagName).toBe('SPAN')
  expect(value.className).toBe('ui-inline-edit__value')
  expect(value.textContent).toBe('Ada')
  expect(value.hasAttribute('data-empty')).toBe(false)
  expect(part('inline-edit-view').hidden).toBe(false)

  expect(trigger().hidden).toBe(false)
  expect(trigger().type).toBe('button')
  expect(trigger().classList.contains('ui-inline-edit__trigger')).toBe(true)
  expect(trigger().classList.contains('ui-button--outline')).toBe(true)
  expect(trigger().classList.contains('ui-button--sm')).toBe(true)

  const editor = part('inline-edit-editor')
  const field = control()

  expect(editor.hidden).toBe(true)
  expect(editor.classList.contains('ui-field')).toBe(true)
  expect(editor.classList.contains('ui-inline-edit__editor')).toBe(true)
  expect(editor.dataset.uiFieldControl).toBe(field.id)
  expect(part('inline-edit-label').getAttribute('for')).toBe(field.id)
  expect(part('inline-edit-label').textContent).toBe('Display name')
  expect(field).toBeInstanceOf(HTMLInputElement)
  expect(field.id).toBe(`${inlineEdit.id}-control`)
  expect(field.getAttribute('aria-describedby')).toBe(part('inline-edit-error').id)
  expect(field.hasAttribute('aria-invalid')).toBe(false)
  expect(field.name).toBe('displayName')
  expect(field.required).toBe(true)
  expect(field.maxLength).toBe(40)
  expect(field.getAttribute('pattern')).toBe('[A-Za-z ]+')
  expect(field.placeholder).toBe('Add a name')
  expect(field.value).toBe('Ada')
  expect(part('inline-edit-error').hidden).toBe(true)
  expect(button('inline-edit-save').textContent).toBe('Save')
  expect(button('inline-edit-cancel').textContent).toBe('Cancel')
  expect(button('inline-edit-cancel').classList.contains('ui-button--outline')).toBe(true)

  const status = part('inline-edit-status')

  expect(status.getAttribute('role')).toBe('status')
  expect(status.getAttribute('aria-live')).toBe('polite')
  expect(status.getAttribute('aria-atomic')).toBe('true')
  expect(status.textContent).toBe('')
})

test('shows the placeholder muted while the value is empty', () => {
  render(<InlineEdit label="Bio" placeholder="Add a short bio" />)

  const value = part('inline-edit-value')

  expect(value.textContent).toBe('Add a short bio')
  expect(value.dataset.empty).toBe('')
  expect(control().value).toBe('')
})

test('Edit opens the editor, focuses the field, and selects its text', () => {
  render(<InlineEdit defaultValue="Ada Lovelace" label="Display name" />)

  click(trigger())

  const field = control()

  expect(part('inline-edit').dataset.state).toBe('editing')
  expect(part('inline-edit-view').hidden).toBe(true)
  expect(part('inline-edit-editor').hidden).toBe(false)
  expect(document.activeElement).toBe(field)
  expect(field.value).toBe('Ada Lovelace')
  expect(field.selectionStart).toBe(0)
  expect(field.selectionEnd).toBe('Ada Lovelace'.length)
})

test('Escape restores the committed value, closes, and returns focus to Edit without leaving the editor', () => {
  const onValueChange = vi.fn<ValueChange>()
  const outside = vi.fn<(event: Event) => void>()

  document.body.addEventListener('keydown', outside)

  render(<InlineEdit defaultValue="Ada" label="Display name" onValueChange={onValueChange} />)

  click(trigger())
  type(control(), 'Grace')

  const event = press(control(), 'Escape')

  document.body.removeEventListener('keydown', outside)

  expect(event.defaultPrevented).toBe(true)
  // A surrounding dialog or popover never sees the Escape.
  expect(outside).not.toHaveBeenCalled()
  expect(part('inline-edit').dataset.state).toBe('reading')
  expect(part('inline-edit-value').textContent).toBe('Ada')
  expect(control().value).toBe('Ada')
  expect(document.activeElement).toBe(trigger())
  expect(onValueChange).not.toHaveBeenCalled()
})

test('Cancel and Escape on an editor button both restore the committed value', () => {
  const onValueChange = vi.fn<ValueChange>()

  render(<InlineEdit defaultValue="Ada" label="Display name" onValueChange={onValueChange} />)

  click(trigger())
  type(control(), 'Grace')
  act(() => {
    button('inline-edit-cancel').focus()
  })
  click(button('inline-edit-cancel'))

  expect(part('inline-edit').dataset.state).toBe('reading')
  expect(part('inline-edit-value').textContent).toBe('Ada')
  expect(document.activeElement).toBe(trigger())

  click(trigger())
  type(control(), 'Grace')
  act(() => {
    button('inline-edit-save').focus()
  })
  press(button('inline-edit-save'), 'Escape')

  expect(part('inline-edit').dataset.state).toBe('reading')
  expect(control().value).toBe('Ada')
  expect(document.activeElement).toBe(trigger())
  expect(onValueChange).not.toHaveBeenCalled()
})

test('Enter saves the trimmed value, reports it, announces it, and focuses Edit', () => {
  const onValueChange = vi.fn<ValueChange>()

  render(<InlineEdit defaultValue="Old" label="Display name" name="displayName" onValueChange={onValueChange} />)

  click(trigger())
  type(control(), '  New  ')

  const event = press(control(), 'Enter')

  expect(event.defaultPrevented).toBe(true)
  expect(onValueChange).toHaveBeenCalledOnce()

  const [value, details] = onValueChange.mock.calls[0] ?? []

  expect(value).toBe('New')
  expect(details).toMatchObject({ name: 'displayName', previousValue: 'Old' })
  expect(details?.preventDefault).toBeTypeOf('function')
  expect(part('inline-edit').dataset.state).toBe('reading')
  expect(part('inline-edit-value').textContent).toBe('New')
  expect(control().value).toBe('New')
  expect(part('inline-edit-status').textContent).toBe('Display name saved.')
  expect(document.activeElement).toBe(trigger())

  // Opening again clears the announcement and starts from the saved value.
  click(trigger())

  expect(part('inline-edit-status').textContent).toBe('')
  expect(control().value).toBe('New')
})

test('saving an unchanged value closes without a change or an announcement', () => {
  const onValueChange = vi.fn<ValueChange>()

  render(<InlineEdit defaultValue="Ada" label="Display name" onValueChange={onValueChange} />)

  click(trigger())
  type(control(), '  Ada ')
  click(button('inline-edit-save'))

  expect(onValueChange).not.toHaveBeenCalled()
  expect(part('inline-edit').dataset.state).toBe('reading')
  expect(part('inline-edit-status').textContent).toBe('')
  expect(document.activeElement).toBe(trigger())
})

test('required whitespace shows the error, keeps the editor open, and keeps focus in the field', () => {
  const onValueChange = vi.fn<ValueChange>()

  render(
    <InlineEdit
      data-error-required="Enter a display name."
      defaultValue="Ada"
      label="Display name"
      onValueChange={onValueChange}
      required
    />
  )

  click(trigger())
  type(control(), '   ')
  press(control(), 'Enter')

  const field = control()
  const error = part('inline-edit-error')

  expect(onValueChange).not.toHaveBeenCalled()
  expect(part('inline-edit').dataset.state).toBe('editing')
  expect(field.value).toBe('')
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(part('inline-edit-editor').dataset.invalid).toBe('true')
  expect(error.hidden).toBe(false)
  expect(error.textContent).toBe('Enter a display name.')
  expect(document.activeElement).toBe(field)
  // The field already had focus, so the status region repeats the message.
  expect(part('inline-edit-status').textContent).toBe('Enter a display name.')

  type(field, 'G')

  expect(field.hasAttribute('aria-invalid')).toBe(false)
  expect(part('inline-edit-editor').hasAttribute('data-invalid')).toBe(false)
  expect(part('inline-edit-error').hidden).toBe(true)
})

test('an invalid save from the Save button moves focus to the field', () => {
  render(<InlineEdit defaultValue="Ada" label="Display name" required />)

  click(trigger())
  type(control(), '')
  act(() => {
    button('inline-edit-save').focus()
  })
  click(button('inline-edit-save'))

  expect(part('inline-edit').dataset.state).toBe('editing')
  expect(control().getAttribute('aria-invalid')).toBe('true')
  expect(part('inline-edit-error').hidden).toBe(false)
  expect(document.activeElement).toBe(control())
  expect(part('inline-edit-status').textContent).toBe('')
})

test('preventDefault keeps the editor open with focus in the field', () => {
  const onValueChange = vi.fn<ValueChange>((_value, details) => {
    details.preventDefault()
  })

  render(<InlineEdit defaultValue="Ada" label="Display name" onValueChange={onValueChange} />)

  click(trigger())
  type(control(), 'Grace')
  click(button('inline-edit-save'))

  expect(onValueChange).toHaveBeenCalledOnce()
  expect(part('inline-edit').dataset.state).toBe('editing')
  expect(control().value).toBe('Grace')
  expect(document.activeElement).toBe(control())
  expect(part('inline-edit-value').textContent).toBe('Ada')
  expect(part('inline-edit-status').textContent).toBe('')
})

test('controlled mode always shows the value prop', () => {
  const onValueChange = vi.fn<ValueChange>()

  render(<InlineEdit label="Display name" onValueChange={onValueChange} value="Ada" />)

  click(trigger())
  type(control(), 'Grace')
  press(control(), 'Enter')

  expect(onValueChange).toHaveBeenCalledWith('Grace', expect.objectContaining({ previousValue: 'Ada' }))
  // The editor closes after an accepted change, but the host has not updated `value` yet.
  expect(part('inline-edit').dataset.state).toBe('reading')
  expect(part('inline-edit-value').textContent).toBe('Ada')
  expect(part('inline-edit-status').textContent).toBe('Display name saved.')

  render(<InlineEdit label="Display name" onValueChange={onValueChange} value="Grace" />)

  expect(part('inline-edit-value').textContent).toBe('Grace')

  click(trigger())

  expect(control().value).toBe('Grace')
})

test('multiline edits in a textarea where Enter adds a line and Control or Command with Enter saves', () => {
  const onValueChange = vi.fn<ValueChange>()

  render(<InlineEdit defaultValue="First line" label="Notes" multiline onValueChange={onValueChange} pattern="x" />)

  click(trigger())

  const field = control()

  expect(field).toBeInstanceOf(HTMLTextAreaElement)
  expect(field.getAttribute('rows')).toBe('3')
  expect(field.hasAttribute('pattern')).toBe(false)
  expect(document.activeElement).toBe(field)
  // The caret goes to the end instead of selecting the text.
  expect(field.selectionStart).toBe('First line'.length)
  expect(field.selectionEnd).toBe('First line'.length)

  type(field, 'First line\nSecond line')

  const enter = press(field, 'Enter')

  expect(enter.defaultPrevented).toBe(false)
  expect(part('inline-edit').dataset.state).toBe('editing')
  expect(onValueChange).not.toHaveBeenCalled()

  const controlEnter = press(field, 'Enter', { ctrlKey: true })

  expect(controlEnter.defaultPrevented).toBe(true)
  expect(onValueChange).toHaveBeenCalledWith(
    'First line\nSecond line',
    expect.objectContaining({ previousValue: 'First line' })
  )
  expect(part('inline-edit').dataset.state).toBe('reading')

  click(trigger())
  type(control(), 'Third')
  press(control(), 'Enter', { metaKey: true })

  expect(onValueChange).toHaveBeenLastCalledWith(
    'Third',
    expect.objectContaining({ previousValue: 'First line\nSecond line' })
  )
  expect(part('inline-edit').dataset.state).toBe('reading')
})

test('ignores Enter and Escape while an input method is composing', () => {
  const onValueChange = vi.fn<ValueChange>()

  render(<InlineEdit defaultValue="Ada" label="Display name" onValueChange={onValueChange} />)

  click(trigger())
  type(control(), 'Grace')

  const enter = press(control(), 'Enter', { isComposing: true })
  const escapeEvent = press(control(), 'Escape', { isComposing: true })

  expect(enter.defaultPrevented).toBe(false)
  expect(escapeEvent.defaultPrevented).toBe(false)
  expect(part('inline-edit').dataset.state).toBe('editing')
  expect(control().value).toBe('Grace')
  expect(onValueChange).not.toHaveBeenCalled()
})

test('headingLevel renders the read-mode value as a heading', () => {
  render(<InlineEdit defaultValue="Quarterly plan" headingLevel={3} label="Title" />)

  const value = part('inline-edit-value')

  expect(value.tagName).toBe('H3')
  expect(value.className).toBe('ui-inline-edit__value')
  expect(value.textContent).toBe('Quarterly plan')
})

test('labels localize the buttons and the saved announcement', () => {
  render(
    <InlineEdit
      defaultValue="Atlas"
      label="Project"
      labels={{ cancel: 'Discard', edit: 'Rename {label}', save: 'Apply', saved: 'Updated {label}.' }}
    />
  )

  expect(trigger().textContent).toBe('Rename Project')
  expect(button('inline-edit-save').textContent).toBe('Apply')
  expect(button('inline-edit-cancel').textContent).toBe('Discard')

  click(trigger())
  type(control(), 'Harbor')
  press(control(), 'Enter')

  expect(part('inline-edit-value').textContent).toBe('Harbor')
  expect(part('inline-edit-status').textContent).toBe('Updated Project.')
})
