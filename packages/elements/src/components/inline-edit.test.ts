// @vitest-environment jsdom
import type { LumenInlineEditChangeDetail } from '@santi020k/lumen-core'
import { afterEach, expect, test } from 'vitest'

import { defineLumenElements, LumenInlineEditElement } from '../define.js'

type Field = HTMLInputElement | HTMLTextAreaElement

afterEach(() => {
  document.body.replaceChildren()
})

const isInlineEdit = (node: Node): node is LumenInlineEditElement => node instanceof LumenInlineEditElement

const isChange = (event: Event): event is CustomEvent<LumenInlineEditChangeDetail> =>
  event instanceof CustomEvent && event.type === 'ui:inline-edit-change'

/** Creates an upgraded, disconnected element with the given attributes. */
const create = (attributes: Record<string, string> = {}): LumenInlineEditElement => {
  defineLumenElements(['InlineEdit'])

  const element = document.createElement('lumen-inline-edit')

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  if (!isInlineEdit(element)) throw new Error('Expected an upgraded InlineEdit element')

  return element
}

const mount = (attributes: Record<string, string> = {}): LumenInlineEditElement => {
  const element = create({ label: 'Project name', name: 'projectName', value: 'Atlas', ...attributes })

  document.body.append(element)

  return element
}

const part = (root: ParentNode, slot: string): HTMLElement => {
  const element = root.querySelector(`[data-slot="${slot}"]`)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected the ${slot} part`)

  return element
}

const button = (root: ParentNode, slot: string): HTMLButtonElement => {
  const element = root.querySelector(`[data-slot="${slot}"]`)

  if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected the ${slot} button`)

  return element
}

const field = (root: ParentNode): Field => {
  const element = root.querySelector('[data-slot="inline-edit-control"]')

  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) return element

  throw new Error('Expected the InlineEdit field')
}

/** Records every change detail; `handle` can reject the change. */
const listen = (
  element: HTMLElement,
  handle: (event: CustomEvent<LumenInlineEditChangeDetail>) => void = () => undefined
): LumenInlineEditChangeDetail[] => {
  const details: LumenInlineEditChangeDetail[] = []

  element.addEventListener('ui:inline-edit-change', event => {
    if (!isChange(event)) return

    details.push(event.detail)

    handle(event)
  })

  return details
}

const onlyDetail = (details: readonly LumenInlineEditChangeDetail[]): LumenInlineEditChangeDetail => {
  const [detail] = details

  if (details.length !== 1 || !detail) throw new Error(`Expected one change, received ${details.length}`)

  return detail
}

const typeInto = (target: Field, text: string): void => {
  target.value = text

  target.dispatchEvent(new Event('input', { bubbles: true }))
}

const press = (target: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  target.dispatchEvent(event)

  return event
}

const buttonText = (element: HTMLElement): string | undefined =>
  element.querySelector('.ui-button__content')?.textContent

test('registers lumen-inline-edit through defineLumenElements', () => {
  defineLumenElements(['InlineEdit'])

  expect(customElements.get('lumen-inline-edit')).toBe(LumenInlineEditElement)
})

test('renders the shared markup with Edit revealed and the editor hidden', () => {
  const element = mount({
    id: 'project',
    maxlength: '80',
    pattern: '[A-Za-z ]+',
    placeholder: 'Untitled',
    required: ''
  })

  expect(element.classList.contains('ui-inline-edit')).toBe(true)
  expect(element.dataset.slot).toBe('inline-edit')
  expect(element.dataset.state).toBe('reading')
  expect(element.getAttribute('data-ui-inline-edit')).toBe('')

  const view = part(element, 'inline-edit-view')
  const value = part(element, 'inline-edit-value')
  const trigger = button(element, 'inline-edit-trigger')
  const editor = part(element, 'inline-edit-editor')
  const label = part(element, 'inline-edit-label')
  const control = field(element)
  const error = part(element, 'inline-edit-error')
  const save = button(element, 'inline-edit-save')
  const cancel = button(element, 'inline-edit-cancel')
  const status = part(element, 'inline-edit-status')

  expect(view.parentElement).toBe(element)
  expect(view.className).toBe('ui-inline-edit__view')
  expect(view.hidden).toBe(false)
  expect(value.localName).toBe('span')
  expect(value.className).toBe('ui-inline-edit__value')
  expect(value.textContent).toBe('Atlas')
  expect(value.hasAttribute('data-empty')).toBe(false)

  expect(trigger.parentElement).toBe(view)
  expect(trigger.type).toBe('button')
  expect(trigger.className).toBe('ui-button ui-button--outline ui-button--sm ui-inline-edit__trigger')
  expect(trigger.hidden).toBe(false)
  expect(buttonText(trigger)).toBe('Edit Project name')

  expect(editor.parentElement).toBe(element)
  expect(editor.className).toBe('ui-field ui-inline-edit__editor')
  expect(editor.hidden).toBe(true)
  expect(editor.getAttribute('data-ui-field')).toBe('')
  expect(editor.dataset.uiFieldControl).toBe('project-control')

  expect(label.localName).toBe('label')
  expect(label.className).toBe('ui-label')
  expect(label.getAttribute('for')).toBe('project-control')
  expect(label.textContent).toBe('Project name')

  expect(control.localName).toBe('input')
  expect(control.className).toBe('ui-input')
  expect(control.getAttribute('type')).toBe('text')
  expect(control.id).toBe('project-control')
  expect(control.getAttribute('aria-describedby')).toBe('project-error')
  expect(control.name).toBe('projectName')
  expect(control.required).toBe(true)
  expect(control.getAttribute('maxlength')).toBe('80')
  expect(control.getAttribute('pattern')).toBe('[A-Za-z ]+')
  expect(control.placeholder).toBe('Untitled')
  expect(control.value).toBe('Atlas')

  expect(error.localName).toBe('p')
  expect(error.className).toBe('ui-field-error')
  expect(error.id).toBe('project-error')
  expect(error.getAttribute('data-ui-field-error')).toBe('')
  expect(error.hidden).toBe(true)

  expect(part(element, 'inline-edit-actions').className).toBe('ui-inline-edit__actions')
  expect(save.type).toBe('button')
  expect(save.className).toBe('ui-button ui-button--default ui-button--default-size')
  expect(buttonText(save)).toBe('Save')
  expect(cancel.type).toBe('button')
  expect(cancel.className).toBe('ui-button ui-button--outline ui-button--default-size')
  expect(buttonText(cancel)).toBe('Cancel')

  expect(status.parentElement).toBe(element)
  expect(status.className).toBe('ui-sr-only')
  expect(status.getAttribute('role')).toBe('status')
  expect(status.getAttribute('aria-live')).toBe('polite')
  expect(status.getAttribute('aria-atomic')).toBe('true')
  expect(status.textContent).toBe('')
})

test('generates part ids when the host has no id', () => {
  const element = mount()
  const control = field(element)

  expect(element.hasAttribute('id')).toBe(false)
  expect(control.id).toMatch(/^lumen-inline-edit-\d+-control$/)
  expect(part(element, 'inline-edit-label').getAttribute('for')).toBe(control.id)
  expect(part(element, 'inline-edit-editor').dataset.uiFieldControl).toBe(control.id)
  expect(control.getAttribute('aria-describedby')).toBe(part(element, 'inline-edit-error').id)
  expect(part(element, 'inline-edit-error').id).toBe(control.id.replace(/-control$/, '-error'))
})

test('renders a clone with its own part ids', () => {
  const element = mount()
  const clone = element.cloneNode(true)

  if (!isInlineEdit(clone)) throw new Error('Expected an upgraded InlineEdit clone')

  document.body.append(clone)

  expect(field(clone).id).not.toBe(field(element).id)
  expect(part(clone, 'inline-edit-label').getAttribute('for')).toBe(field(clone).id)
  expect(clone.querySelectorAll('[data-slot="inline-edit-control"]')).toHaveLength(1)
  expect(clone.querySelectorAll('[data-slot="inline-edit-view"]')).toHaveLength(1)
  expect(clone.value).toBe('Atlas')
  expect(button(clone, 'inline-edit-trigger').hidden).toBe(false)
})

test('opens the editor, saves a trimmed change, and announces it', () => {
  const element = mount()
  const details = listen(element)
  const trigger = button(element, 'inline-edit-trigger')
  const control = field(element)

  trigger.click()

  expect(element.dataset.state).toBe('editing')
  expect(part(element, 'inline-edit-view').hidden).toBe(true)
  expect(part(element, 'inline-edit-editor').hidden).toBe(false)
  expect(document.activeElement).toBe(control)

  typeInto(control, '  Atlas Prime  ')
  button(element, 'inline-edit-save').click()

  const detail = onlyDetail(details)

  expect(detail).toMatchObject({ name: 'projectName', previousValue: 'Atlas', value: 'Atlas Prime' })
  expect(typeof detail.revert).toBe('function')
  expect(element.value).toBe('Atlas Prime')
  expect(element.dataset.state).toBe('reading')
  expect(part(element, 'inline-edit-value').textContent).toBe('Atlas Prime')
  expect(part(element, 'inline-edit-editor').hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)
  expect(part(element, 'inline-edit-status').textContent).toBe('Project name saved.')
  // A user's save is not reflected to the attribute.
  expect(element.getAttribute('value')).toBe('Atlas')

  detail.revert()

  expect(element.value).toBe('Atlas')
  expect(part(element, 'inline-edit-value').textContent).toBe('Atlas')
})

test('saves a single-line field with Enter and closes without an event when unchanged', () => {
  const element = mount()
  const details = listen(element)
  const control = field(element)

  element.open()
  typeInto(control, 'Nova')

  expect(press(control, 'Enter').defaultPrevented).toBe(true)
  expect(onlyDetail(details).value).toBe('Nova')

  element.open()

  expect(press(control, 'Enter').defaultPrevented).toBe(true)
  expect(element.dataset.state).toBe('reading')
  expect(details).toHaveLength(1)
})

test('keeps the editor open when a listener rejects the change', () => {
  const element = mount()

  listen(element, event => {
    event.preventDefault()
  })

  const control = field(element)

  button(element, 'inline-edit-trigger').click()
  typeInto(control, 'Rejected')
  button(element, 'inline-edit-save').click()

  expect(element.dataset.state).toBe('editing')
  expect(part(element, 'inline-edit-editor').hidden).toBe(false)
  expect(control.value).toBe('Rejected')
  expect(document.activeElement).toBe(control)
  expect(element.value).toBe('Atlas')
  expect(part(element, 'inline-edit-value').textContent).toBe('Atlas')
})

test('Escape and Cancel restore the committed value and focus Edit', () => {
  const element = mount()
  const details = listen(element)
  const trigger = button(element, 'inline-edit-trigger')
  const control = field(element)
  const outside = new AbortController()
  let reachedDocument = false

  document.addEventListener(
    'keydown',
    () => {
      reachedDocument = true
    },
    { signal: outside.signal }
  )

  trigger.click()
  typeInto(control, 'Discarded')

  const escapeEvent = press(control, 'Escape')

  outside.abort()

  expect(escapeEvent.defaultPrevented).toBe(true)
  expect(reachedDocument).toBe(false)
  expect(element.dataset.state).toBe('reading')
  expect(control.value).toBe('Atlas')
  expect(document.activeElement).toBe(trigger)

  trigger.click()
  typeInto(control, 'Also discarded')
  button(element, 'inline-edit-cancel').click()

  expect(element.dataset.state).toBe('reading')
  expect(control.value).toBe('Atlas')
  expect(element.value).toBe('Atlas')
  expect(document.activeElement).toBe(trigger)
  expect(details).toHaveLength(0)
})

test('shows the FieldError for a required value that is only spaces', () => {
  const element = mount({ 'data-error-required': 'Enter a project name.', required: '' })
  const details = listen(element)
  const control = field(element)
  const editor = part(element, 'inline-edit-editor')
  const error = part(element, 'inline-edit-error')

  button(element, 'inline-edit-trigger').click()
  typeInto(control, '   ')
  button(element, 'inline-edit-save').click()

  expect(control.value).toBe('')
  expect(error.hidden).toBe(false)
  expect(error.textContent).toBe('Enter a project name.')
  expect(control.getAttribute('aria-invalid')).toBe('true')
  expect(editor.dataset.invalid).toBe('true')
  expect(element.dataset.state).toBe('editing')
  expect(document.activeElement).toBe(control)
  // The field already had focus, so the status region repeats the message.
  expect(part(element, 'inline-edit-status').textContent).toBe('Enter a project name.')
  expect(details).toHaveLength(0)

  typeInto(control, 'Atlas Prime')

  expect(error.hidden).toBe(true)
  expect(control.hasAttribute('aria-invalid')).toBe(false)
  expect(editor.hasAttribute('data-invalid')).toBe(false)
})

test('updates the label, button text, and saved announcement from attributes', () => {
  const element = mount()
  const trigger = button(element, 'inline-edit-trigger')

  element.setAttribute('label', 'Workspace name')

  expect(part(element, 'inline-edit-label').textContent).toBe('Workspace name')
  expect(buttonText(trigger)).toBe('Edit Workspace name')

  element.setAttribute('edit-label', 'Rename {label}')
  element.setAttribute('save-label', 'Keep')
  element.setAttribute('cancel-label', 'Discard')
  element.setAttribute('saved-label', 'Saved {label}.')

  expect(buttonText(trigger)).toBe('Rename Workspace name')
  expect(buttonText(button(element, 'inline-edit-save'))).toBe('Keep')
  expect(buttonText(button(element, 'inline-edit-cancel'))).toBe('Discard')

  trigger.click()
  typeInto(field(element), 'Nova')
  button(element, 'inline-edit-save').click()

  expect(part(element, 'inline-edit-status').textContent).toBe('Saved Workspace name.')

  element.removeAttribute('edit-label')

  expect(buttonText(trigger)).toBe('Edit Workspace name')
})

test('replaces the committed value whenever the value attribute is set', () => {
  const element = mount()
  const details = listen(element)

  element.setAttribute('value', 'Nova')

  expect(element.value).toBe('Nova')
  expect(part(element, 'inline-edit-value').textContent).toBe('Nova')
  expect(field(element).value).toBe('Nova')

  element.open()
  typeInto(field(element), 'Nova Prime')
  button(element, 'inline-edit-save').click()

  expect(element.value).toBe('Nova Prime')

  // Writing the same attribute text again reverts the user's save.
  element.setAttribute('value', 'Nova')

  expect(element.value).toBe('Nova')
  expect(part(element, 'inline-edit-value').textContent).toBe('Nova')
  expect(details).toHaveLength(1)
})

test('forwards field constraints and shows the placeholder while the value is empty', () => {
  const element = mount({ placeholder: 'Untitled', value: '' })
  const value = part(element, 'inline-edit-value')

  expect(value.textContent).toBe('Untitled')
  expect(value.getAttribute('data-empty')).toBe('')

  element.setAttribute('placeholder', 'No name yet')

  expect(value.textContent).toBe('No name yet')
  expect(field(element).placeholder).toBe('No name yet')

  element.setAttribute('required', '')

  expect(field(element).required).toBe(true)

  element.removeAttribute('required')

  expect(field(element).required).toBe(false)

  element.setAttribute('maxlength', '12')
  element.setAttribute('name', 'title')
  element.setAttribute('pattern', '[a-z]+')

  expect(field(element).getAttribute('maxlength')).toBe('12')
  expect(field(element).name).toBe('title')
  expect(field(element).getAttribute('pattern')).toBe('[a-z]+')

  element.value = 'Atlas'

  expect(value.textContent).toBe('Atlas')
  expect(value.hasAttribute('data-empty')).toBe(false)
})

test('rebuilds the field for multiline and keeps the committed value', () => {
  const element = mount({ pattern: '[A-Za-z ]+' })
  const details = listen(element)

  element.setAttribute('multiline', '')

  const textarea = field(element)

  expect(textarea.localName).toBe('textarea')
  expect(textarea.className).toBe('ui-textarea')
  expect(textarea.getAttribute('rows')).toBe('3')
  expect(textarea.hasAttribute('pattern')).toBe(false)
  expect(textarea.value).toBe('Atlas')
  expect(textarea.name).toBe('projectName')
  expect(element.querySelectorAll('[data-slot="inline-edit-control"]')).toHaveLength(1)
  expect(element.querySelectorAll('[data-slot="inline-edit-view"]')).toHaveLength(1)
  expect(button(element, 'inline-edit-trigger').hidden).toBe(false)

  button(element, 'inline-edit-trigger').click()
  typeInto(textarea, 'Line one\nLine two')

  expect(press(textarea, 'Enter').defaultPrevented).toBe(false)
  expect(element.dataset.state).toBe('editing')

  press(textarea, 'Enter', { ctrlKey: true })

  expect(onlyDetail(details).value).toBe('Line one\nLine two')
  expect(element.value).toBe('Line one\nLine two')

  element.removeAttribute('multiline')

  expect(field(element).localName).toBe('input')
  expect(field(element).getAttribute('pattern')).toBe('[A-Za-z ]+')
  expect(element.value).toBe('Line one\nLine two')
  expect(element.querySelectorAll('[data-slot="inline-edit-control"]')).toHaveLength(1)
})

test('renders the value as a clamped heading and rebuilds when heading-level changes', () => {
  const element = mount({ 'heading-level': '3' })

  expect(part(element, 'inline-edit-value').localName).toBe('h3')

  element.setAttribute('heading-level', '9')

  expect(part(element, 'inline-edit-value').localName).toBe('h6')
  expect(part(element, 'inline-edit-value').textContent).toBe('Atlas')

  // A rebuild while editing closes the editor and keeps focus on the new Edit button.
  element.open()
  element.setAttribute('heading-level', '1')

  expect(part(element, 'inline-edit-value').localName).toBe('h1')
  expect(element.dataset.state).toBe('reading')
  expect(document.activeElement).toBe(button(element, 'inline-edit-trigger'))

  element.removeAttribute('heading-level')

  expect(part(element, 'inline-edit-value').localName).toBe('span')
  expect(element.querySelectorAll('[data-slot="inline-edit-value"]')).toHaveLength(1)
})

test('sets the value property before and after connection without an event', () => {
  const element = create({ label: 'Project name' })

  element.value = 'Draft'

  expect(element.value).toBe('Draft')

  document.body.append(element)

  const details = listen(element)

  expect(part(element, 'inline-edit-value').textContent).toBe('Draft')
  expect(field(element).value).toBe('Draft')

  element.value = 'Server'

  expect(part(element, 'inline-edit-value').textContent).toBe('Server')

  // An open editor keeps the user's draft; Cancel restores the latest value.
  element.open()
  typeInto(field(element), 'Typed')
  element.value = 'Latest'

  expect(field(element).value).toBe('Typed')

  element.cancel()

  expect(element.dataset.state).toBe('reading')
  expect(field(element).value).toBe('Latest')
  expect(element.value).toBe('Latest')
  expect(details).toHaveLength(0)
})

test('keeps the committed value across disconnect and reconnect without duplicate events', () => {
  const element = mount()
  const details = listen(element)

  element.open()
  typeInto(field(element), 'Atlas Prime')
  button(element, 'inline-edit-save').click()

  // Disconnecting while editing restores the read view with the committed value.
  element.open()
  typeInto(field(element), 'Unsaved')
  element.remove()

  expect(element.dataset.state).toBe('reading')
  expect(element.value).toBe('Atlas Prime')
  expect(field(element).value).toBe('Atlas Prime')
  expect(button(element, 'inline-edit-trigger').hidden).toBe(true)

  document.body.append(element)

  expect(element.value).toBe('Atlas Prime')
  expect(part(element, 'inline-edit-value').textContent).toBe('Atlas Prime')
  expect(button(element, 'inline-edit-trigger').hidden).toBe(false)
  expect(element.querySelectorAll('[data-slot="inline-edit-view"]')).toHaveLength(1)
  expect(element.querySelectorAll('[data-slot="inline-edit-editor"]')).toHaveLength(1)
  expect(element.querySelectorAll('[data-slot="inline-edit-status"]')).toHaveLength(1)

  button(element, 'inline-edit-trigger').click()
  typeInto(field(element), 'Atlas Two')
  button(element, 'inline-edit-save').click()

  expect(details).toHaveLength(2)
  expect(details[1]).toMatchObject({ previousValue: 'Atlas Prime', value: 'Atlas Two' })
  expect(element.value).toBe('Atlas Two')
})
