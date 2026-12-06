// @vitest-environment jsdom
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenInlineEditController,
  formatLumenInlineEditLabel,
  getLumenInlineEditValidationMessage,
  type LumenInlineEditChangeDetail,
  type LumenInlineEditController,
  type LumenInlineEditControllerOptions,
  lumenInlineEditChangeEvent,
  lumenInlineEditLabels,
  normalizeLumenInlineEditValue,
  readLumenInlineEditLabels,
  resolveLumenInlineEditLabels
} from './inline-edit.js'

const controllers: LumenInlineEditController[] = []

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy()

  document.body.replaceChildren()
})

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected InlineEdit fixture part')

  return element
}

interface FixtureOptions {
  attributes?: string
  controlAttributes?: string
  multiline?: boolean
  /** Markup placed inside the view before the value, such as a nested InlineEdit. */
  prefix?: string
  value?: string
}

const fixture = (
  {
    attributes = '',
    controlAttributes = 'required maxlength="40"',
    multiline = false,
    prefix = '',
    value = 'Atlas'
  }: FixtureOptions = {},
  options: LumenInlineEditControllerOptions = {}
) => {
  const control = multiline
    ? `<textarea id="name-control" name="projectName" data-slot="inline-edit-control" aria-describedby="name-error" ${controlAttributes}>${value}</textarea>`
    : `<input id="name-control" name="projectName" data-slot="inline-edit-control" aria-describedby="name-error" value="${value}" ${controlAttributes}>`

  document.body.innerHTML = `<button type="button" id="outside">Outside</button>
  <div data-ui-inline-edit data-slot="inline-edit" data-state="reading" ${attributes}>
    <div data-slot="inline-edit-view">
      ${prefix}
      <span data-slot="inline-edit-value">${value}</span>
      <button type="button" data-slot="inline-edit-trigger" hidden>Edit Project name</button>
    </div>
    <div data-slot="inline-edit-editor" data-ui-field hidden>
      <label data-slot="inline-edit-label" for="name-control">Project name</label>
      ${control}
      <p id="name-error" data-slot="inline-edit-error" data-ui-field-error hidden></p>
      <div data-slot="inline-edit-actions">
        <button type="button" data-slot="inline-edit-save">Save</button>
        <button type="button" data-slot="inline-edit-cancel">Cancel</button>
      </div>
    </div>
    <span data-slot="inline-edit-status" role="status"></span>
  </div>`

  const root = required(document.querySelector<HTMLElement>('[data-ui-inline-edit]'))
  const controller = createLumenInlineEditController(root, options)

  controllers.push(controller)

  const input = required(
    root.querySelector<HTMLInputElement | HTMLTextAreaElement>('[data-slot="inline-edit-control"]')
  )

  return {
    cancelButton: required(root.querySelector<HTMLButtonElement>('[data-slot="inline-edit-cancel"]')),
    controller,
    editor: required(root.querySelector<HTMLElement>('[data-slot="inline-edit-editor"]')),
    error: required(root.querySelector<HTMLElement>('[data-slot="inline-edit-error"]')),
    input,
    outside: required(document.querySelector<HTMLButtonElement>('#outside')),
    root,
    saveButton: required(root.querySelector<HTMLButtonElement>('[data-slot="inline-edit-save"]')),
    status: required(root.querySelector<HTMLElement>('[data-slot="inline-edit-status"]')),
    trigger: required(
      root.querySelector<HTMLButtonElement>('[data-slot="inline-edit-view"] > [data-slot="inline-edit-trigger"]')
    ),
    valueText: required(
      root.querySelector<HTMLElement>('[data-slot="inline-edit-view"] > [data-slot="inline-edit-value"]')
    ),
    view: required(root.querySelector<HTMLElement>('[data-slot="inline-edit-view"]'))
  }
}

const type = (control: HTMLInputElement | HTMLTextAreaElement, text: string): void => {
  control.value = text

  control.dispatchEvent(new Event('input', { bubbles: true }))
}

const press = (target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  target.dispatchEvent(event)

  return event
}

const isChangeEvent = (event: Event): event is CustomEvent<LumenInlineEditChangeDetail> =>
  event instanceof CustomEvent && event.type === lumenInlineEditChangeEvent

const collectChanges = (root: HTMLElement, listener?: (event: CustomEvent<LumenInlineEditChangeDetail>) => void) => {
  const details: LumenInlineEditChangeDetail[] = []

  root.addEventListener(lumenInlineEditChangeEvent, event => {
    if (!isChangeEvent(event)) return

    details.push(event.detail)

    listener?.(event)
  })

  return details
}

describe('InlineEdit helpers', () => {
  it('resolves labels, ignoring blank overrides', () => {
    expect(resolveLumenInlineEditLabels(undefined)).toEqual(lumenInlineEditLabels)
    expect(resolveLumenInlineEditLabels({ edit: 'Rename {label}', save: '  ' })).toEqual({
      ...lumenInlineEditLabels,
      edit: 'Rename {label}'
    })
  })

  it('reads authored label attributes', () => {
    const attributes: Record<string, string> = { 'cancel-label': 'Discard', 'saved-label': 'Updated.' }

    expect(readLumenInlineEditLabels(name => attributes[name] ?? null)).toEqual({
      cancel: 'Discard',
      edit: 'Edit {label}',
      save: 'Save',
      saved: 'Updated.'
    })
  })

  it('formats every label token and keeps templates without one', () => {
    expect(formatLumenInlineEditLabel('Edit {label}', 'Venue')).toBe('Edit Venue')
    expect(formatLumenInlineEditLabel('{label}: {label}', 'A')).toBe('A: A')
    expect(formatLumenInlineEditLabel('Rename event', 'Venue')).toBe('Rename event')
  })

  it('formats long labels in linear time', () => {
    const started = performance.now()

    formatLumenInlineEditLabel('{label}'.repeat(50_000), 'x'.repeat(10))
    formatLumenInlineEditLabel(`{${'{'.repeat(200_000)}label`, 'x')

    expect(performance.now() - started).toBeLessThan(1000)
  })

  it('normalizes values by trimming and rejecting non-strings', () => {
    expect(normalizeLumenInlineEditValue('  South Hall \n')).toBe('South Hall')
    expect(normalizeLumenInlineEditValue(42)).toBe('')
    expect(normalizeLumenInlineEditValue(undefined)).toBe('')
  })

  it('prefers data-error messages on the control, then the root', () => {
    const { input, root } = fixture({ attributes: 'data-error-required="Name the project."' })

    input.value = ''

    expect(getLumenInlineEditValidationMessage(input, root)).toBe('Name the project.')

    input.setAttribute('data-error-required', 'Enter a name.')

    expect(getLumenInlineEditValidationMessage(input, root)).toBe('Enter a name.')

    input.value = 'Atlas'

    expect(getLumenInlineEditValidationMessage(input, root)).toBe('')
  })
})

describe('createLumenInlineEditController', () => {
  it('reveals Edit and keeps the editor hidden in read mode', () => {
    const { controller, editor, root, trigger, view } = fixture()

    expect(trigger.hidden).toBe(false)
    expect(editor.hidden).toBe(true)
    expect(view.hidden).toBe(false)
    expect(root.dataset.state).toBe('reading')
    expect(controller.state).toBe('reading')
    expect(controller.value).toBe('Atlas')
  })

  it('opens with the committed value, focuses and selects the field', () => {
    const states: string[] = []
    const { editor, input, root, trigger, view } = fixture({}, { onStateChange: state => states.push(state) })

    trigger.click()

    expect(root.dataset.state).toBe('editing')
    expect(editor.hidden).toBe(false)
    expect(view.hidden).toBe(true)
    expect(document.activeElement).toBe(input)
    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe('Atlas'.length)
    expect(states).toEqual(['editing'])
  })

  it('Enter saves a trimmed value, dispatches the change, announces it and focuses Edit', () => {
    const states: string[] = []
    const { controller, editor, input, root, status, trigger, valueText } = fixture(
      {},
      { onStateChange: state => states.push(state) }
    )
    const changes = collectChanges(root)

    trigger.click()
    type(input, '  Borealis  ')

    const enter = press(input, 'Enter')

    expect(enter.defaultPrevented).toBe(true)
    expect(changes).toHaveLength(1)
    expect(changes[0]).toMatchObject({ name: 'projectName', previousValue: 'Atlas', value: 'Borealis' })
    expect(changes[0]?.revert).toBeTypeOf('function')
    expect(valueText.textContent).toBe('Borealis')
    expect(controller.value).toBe('Borealis')
    expect(editor.hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
    expect(status.textContent).toBe('Project name saved.')
    expect(states).toEqual(['editing', 'reading'])
  })

  it('the Save button saves and a custom saved label is announced', () => {
    const { input, root, saveButton, status, trigger } = fixture({
      attributes: 'data-ui-inline-edit-saved-label="Saved {label}."'
    })

    collectChanges(root)
    trigger.click()
    type(input, 'Borealis')
    saveButton.click()

    expect(status.textContent).toBe('Saved Project name.')
    expect(document.activeElement).toBe(trigger)
  })

  it('an unchanged save closes without an event or announcement', () => {
    const { input, root, status, trigger } = fixture()
    const changes = collectChanges(root)

    trigger.click()
    type(input, ' Atlas ')
    press(input, 'Enter')

    expect(changes).toEqual([])
    expect(status.textContent).toBe('')
    expect(root.dataset.state).toBe('reading')
    expect(document.activeElement).toBe(trigger)
  })

  it('Escape restores the committed value, stops propagation and focuses Edit', () => {
    const { input, root, trigger, valueText } = fixture()
    const outer = vi.fn()

    document.body.addEventListener('keydown', outer)
    trigger.click()
    type(input, 'Draft')

    const escapeEvent = press(input, 'Escape')

    expect(escapeEvent.defaultPrevented).toBe(true)
    expect(outer).not.toHaveBeenCalled()
    expect(input.value).toBe('Atlas')
    expect(valueText.textContent).toBe('Atlas')
    expect(root.dataset.state).toBe('reading')
    expect(document.activeElement).toBe(trigger)

    document.body.removeEventListener('keydown', outer)
  })

  it('the Cancel button restores the value and reopening starts from it', () => {
    const { cancelButton, input, trigger } = fixture()

    trigger.click()
    type(input, 'Draft')
    cancelButton.click()
    trigger.click()

    expect(input.value).toBe('Atlas')
  })

  it('an invalid value shows the error, keeps the editor open and focus in the field', () => {
    const { editor, error, input, root, saveButton, status, trigger } = fixture({
      attributes: 'data-error-required="Name the project."'
    })
    const changes = collectChanges(root)

    trigger.click()
    type(input, '   ')
    saveButton.click()

    expect(changes).toEqual([])
    expect(input.value).toBe('')
    expect(root.dataset.state).toBe('editing')
    expect(error.hidden).toBe(false)
    expect(error.textContent).toBe('Name the project.')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(editor.dataset.invalid).toBe('true')
    expect(document.activeElement).toBe(input)
    // The field already had focus, so the status carries the message.
    expect(status.textContent).toBe('Name the project.')

    type(input, 'B')

    expect(error.hidden).toBe(true)
    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(editor.dataset.invalid).toBeUndefined()
  })

  it('invalid input from Enter keeps the editor open', () => {
    const { input, root, trigger } = fixture({ controlAttributes: 'pattern="[A-Z].*"' })

    trigger.click()
    type(input, 'lowercase')
    press(input, 'Enter')

    expect(root.dataset.state).toBe('editing')
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('preventDefault keeps the editor open with focus in the field', () => {
    const { controller, input, root, trigger, valueText } = fixture()

    collectChanges(root, event => {
      event.preventDefault()
    })
    trigger.click()
    type(input, 'Rejected')

    expect(controller.save()).toBe(false)
    expect(root.dataset.state).toBe('editing')
    expect(valueText.textContent).toBe('Atlas')
    expect(controller.value).toBe('Atlas')
    expect(document.activeElement).toBe(input)
  })

  it('a listener can explain a rejection with a custom validity message', () => {
    const { error, input, root, trigger } = fixture()

    collectChanges(root, event => {
      event.preventDefault()

      input.setCustomValidity('That name is taken.')
    })
    trigger.click()
    type(input, 'Taken')
    press(input, 'Enter')

    expect(error.hidden).toBe(false)
    expect(error.textContent).toBe('That name is taken.')
  })

  it('revert restores the previous value until a later save replaces it', () => {
    const { controller, input, root, trigger, valueText } = fixture()
    const changes = collectChanges(root)

    trigger.click()
    type(input, 'Borealis')
    press(input, 'Enter')
    changes[0]?.revert()

    expect(controller.value).toBe('Atlas')
    expect(valueText.textContent).toBe('Atlas')

    trigger.click()
    type(input, 'Cobalt')
    press(input, 'Enter')
    trigger.click()
    type(input, 'Delta')
    press(input, 'Enter')
    changes[1]?.revert()

    expect(controller.value).toBe('Delta')
  })

  it('multiline keeps Enter for new lines and saves with Control or Command and Enter', () => {
    const { controller, input, root, trigger } = fixture({ multiline: true, value: 'First line' })

    collectChanges(root)
    trigger.click()

    expect(input.selectionStart).toBe('First line'.length)

    type(input, 'First line\nSecond line')

    const enter = press(input, 'Enter')

    expect(enter.defaultPrevented).toBe(false)
    expect(root.dataset.state).toBe('editing')

    press(input, 'Enter', { ctrlKey: true })

    expect(controller.value).toBe('First line\nSecond line')

    trigger.click()
    type(input, 'Third')
    press(input, 'Enter', { metaKey: true })

    expect(controller.value).toBe('Third')
  })

  it('ignores Enter and Escape while text is being composed', () => {
    const { input, root, trigger } = fixture()

    trigger.click()
    type(input, 'Composing')
    press(input, 'Enter', { isComposing: true })
    press(input, 'Escape', { isComposing: true })

    expect(root.dataset.state).toBe('editing')
    expect(input.value).toBe('Composing')
  })

  it('Escape on the Save button also cancels', () => {
    const { input, root, saveButton, trigger } = fixture()

    trigger.click()
    type(input, 'Draft')
    press(saveButton, 'Escape')

    expect(root.dataset.state).toBe('reading')
    expect(input.value).toBe('Atlas')
  })

  it('programmatic cancel leaves focus that is outside the editor alone', () => {
    const { controller, outside, trigger } = fixture()

    trigger.click()
    outside.focus()
    controller.cancel()

    expect(document.activeElement).toBe(outside)
  })

  it('setValue replaces the committed value without an event and keeps an open draft', () => {
    const { controller, input, root, trigger, valueText } = fixture()
    const changes = collectChanges(root)

    controller.setValue('Borealis')

    expect(valueText.textContent).toBe('Borealis')
    expect(input.value).toBe('Borealis')

    trigger.click()
    type(input, 'Draft')
    controller.setValue('Cobalt')

    expect(input.value).toBe('Draft')

    controller.cancel()

    expect(input.value).toBe('Cobalt')
    expect(changes).toEqual([])
  })

  it('shows the placeholder, marked empty, while the value is empty', () => {
    const { controller, valueText } = fixture({ controlAttributes: 'placeholder="Add a name"' })

    controller.setValue('')

    expect(valueText.textContent).toBe('Add a name')
    expect(valueText.dataset.empty).toBe('')

    controller.setValue('Atlas')

    expect(valueText.dataset.empty).toBeUndefined()
  })

  it('keeps value text as text, never markup', () => {
    const { controller, input, root, trigger, valueText } = fixture()

    collectChanges(root)
    trigger.click()
    type(input, '<img src=x onerror=alert(1)>')
    press(input, 'Enter')

    expect(controller.value).toBe('<img src=x onerror=alert(1)>')
    expect(valueText.children).toHaveLength(0)
  })

  it('ignores parts that belong to a nested InlineEdit', () => {
    const { root, trigger } = fixture({
      prefix:
        '<div data-ui-inline-edit id="nested"><span data-slot="inline-edit-value">Nested</span><button type="button" data-slot="inline-edit-trigger" hidden>Nested</button></div>'
    })
    const nestedTrigger = required(document.querySelector<HTMLButtonElement>('#nested button'))

    expect(trigger.hidden).toBe(false)
    expect(nestedTrigger.hidden).toBe(true)

    trigger.click()

    expect(root.dataset.state).toBe('editing')
    expect(required(document.querySelector<HTMLElement>('#nested [data-slot="inline-edit-value"]')).textContent).toBe(
      'Nested'
    )
  })

  it('destroy restores the read view with the committed value and removes listeners', () => {
    const { controller, editor, input, root, trigger, view } = fixture()

    trigger.click()
    type(input, 'Draft')
    controller.destroy()

    expect(input.value).toBe('Atlas')
    expect(editor.hidden).toBe(true)
    expect(view.hidden).toBe(false)
    expect(trigger.hidden).toBe(true)
    expect(root.dataset.state).toBe('reading')

    trigger.hidden = false
    trigger.click()

    expect(editor.hidden).toBe(true)

    controller.open()
    controller.setValue('Ignored')

    expect(controller.save()).toBe(false)
    expect(controller.value).toBe('Atlas')
  })

  it('returns an inert controller for incomplete markup', () => {
    const root = document.createElement('div')

    root.setAttribute('data-ui-inline-edit', '')
    document.body.append(root)

    const controller = createLumenInlineEditController(root)

    controller.open()

    expect(controller.state).toBe('reading')
    expect(controller.save()).toBe(false)
    expect(controller.value).toBe('')
  })
})
