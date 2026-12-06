// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { registerEditableTickets } from '../templates/astro/editable-ticket/src/lumen/editable-ticket-controller.js'

registerEditableTickets()

afterEach(() => {
  document.body.replaceChildren()
})

type Field = 'name' | 'venue'

let instance = 0

/** Mirrors the InlineEdit markup that editable-ticket.astro renders for each field. */
const inlineEdit = (prefix: string, field: Field, label: string, value: string, edit: string): string =>
  `<div class="ui-inline-edit" data-error-required="Enter a value." data-field="${field}" data-slot="inline-edit" data-state="reading" data-ui-inline-edit data-ui-inline-edit-saved-label="Event updated." data-ui-owner="editable-ticket" id="${prefix}-${field}">` +
  `<div data-slot="inline-edit-view"><span data-slot="inline-edit-value">${value}</span><button type="button" data-slot="inline-edit-trigger" hidden>${edit}</button></div>` +
  `<div data-slot="inline-edit-editor" hidden><label data-slot="inline-edit-label" for="${prefix}-${field}-control">${label}</label>` +
  `<input id="${prefix}-${field}-control" data-slot="inline-edit-control" name="${field}" required maxlength="120" value="${value}">` +
  `<p data-slot="inline-edit-error" hidden></p><button type="button" data-slot="inline-edit-save">Save</button><button type="button" data-slot="inline-edit-cancel">Cancel</button></div>` +
  '<span data-slot="inline-edit-status" role="status"></span></div>'

const mount = () => {
  instance += 1

  const prefix = `ticket-${instance}`
  const root = document.createElement('lumen-editable-ticket')

  root.innerHTML =
    '<article class="editable-ticket"><div class="ticket-face">' +
    inlineEdit(prefix, 'name', 'Event name', 'Type', 'Edit event name') +
    inlineEdit(prefix, 'venue', 'Venue', 'North', 'Edit venue') +
    '</div></article><section class="ticket-listing"><h3 data-name>Type</h3><span data-venue>North</span></section>' +
    '<button type="button" data-undo hidden disabled>Undo edit</button><p data-status></p>'

  document.body.append(root)

  const get = <T extends Element>(selector: string, type: new () => T): T => {
    const node = root.querySelector<T>(selector)

    if (!(node instanceof type)) throw new Error(`Missing fixture ${selector}`)

    return node
  }

  const part = (field: Field, slot: string) =>
    get(`[data-field="${field}"] [data-slot="inline-edit-${slot}"]`, HTMLElement)
  const input = (field: Field) => get(`[data-field="${field}"] input`, HTMLInputElement)
  const listing = (field: Field) => get(`.ticket-listing [data-${field}]`, HTMLElement).textContent

  const edit = (field: Field, text: string) => {
    part(field, 'trigger').click()

    const control = input(field)

    control.value = text

    control.dispatchEvent(new Event('input', { bubbles: true }))

    return control
  }

  const save = (field: Field) => {
    part(field, 'save').click()
  }

  const undo = () => get('[data-undo]', HTMLButtonElement)

  return { edit, get, input, listing, part, root, save, undo }
}

const recordChanges = (root: HTMLElement): unknown[] => {
  const events: unknown[] = []

  root.addEventListener('ui:event-change', event => {
    if (event instanceof CustomEvent) events.push(event.detail)
  })

  return events
}

test('reveals the editing controls once the script runs', () => {
  const { part, undo } = mount()

  expect(part('name', 'trigger').hidden).toBe(false)
  expect(part('venue', 'trigger').hidden).toBe(false)
  expect(undo().hidden).toBe(false)
  expect(undo().disabled).toBe(true)
})

test('drafts preview in the listing, save trims and undo restores the complete event', () => {
  const { edit, input, listing, part, root, save, undo } = mount()
  const events = recordChanges(root)

  expect(edit('venue', ' South ')).toBe(document.activeElement)
  expect(listing('venue')).toBe(' South ')
  expect(part('venue', 'value').textContent).toBe('North')
  expect(undo().disabled).toBe(true)
  expect(events).toEqual([])

  save('venue')

  expect(listing('venue')).toBe('South')
  expect(part('venue', 'value').textContent).toBe('South')
  expect(input('venue').value).toBe('South')
  expect(part('venue', 'status').textContent).toBe('Event updated.')
  expect(document.activeElement).toBe(part('venue', 'trigger'))
  expect(undo().disabled).toBe(false)

  undo().click()

  expect(listing('venue')).toBe('North')
  expect(part('venue', 'value').textContent).toBe('North')
  expect(input('venue').value).toBe('North')
  expect(root.querySelector('[data-status]')?.textContent).toBe('Edit undone.')
  expect(document.activeElement).toBe(part('name', 'trigger'))
  expect(undo().disabled).toBe(true)
  expect(events).toEqual([
    { value: { name: 'Type', venue: 'South' }, reason: 'save' },
    { value: { name: 'Type', venue: 'North' }, reason: 'undo' }
  ])
})

test('Escape cancels, unchanged saves keep undo, one draft opens at a time, and instances stay isolated', () => {
  const first = mount()
  const second = mount()
  const events = recordChanges(first.root)

  first.edit('name', 'Changed')
  first.save('name')

  first.edit('name', 'Discard').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

  expect(first.listing('name')).toBe('Changed')
  expect(first.part('name', 'editor').hidden).toBe(true)
  expect(document.activeElement).toBe(first.part('name', 'trigger'))

  first.edit('name', 'Changed')

  expect(first.undo().disabled).toBe(true)

  first.save('name')

  expect(events).toHaveLength(1)
  expect(first.undo().disabled).toBe(false)

  first.edit('venue', 'Draft hall')
  first.part('name', 'trigger').click()

  expect(first.part('venue', 'editor').hidden).toBe(true)
  expect(first.listing('venue')).toBe('North')
  expect(first.input('venue').value).toBe('North')
  expect(first.part('name', 'editor').hidden).toBe(false)
  expect(document.activeElement).toBe(first.input('name'))

  first.part('name', 'cancel').click()
  first.undo().click()

  expect(first.listing('name')).toBe('Type')
  expect(second.listing('name')).toBe('Type')
  expect(second.part('name', 'value').textContent).toBe('Type')
})

test('invalid input keeps the editor open with the recipe message, and markup stays text', () => {
  const { edit, get, input, listing, part, root, save } = mount()
  const events = recordChanges(root)

  edit('name', '   ')
  save('name')

  expect(part('name', 'editor').hidden).toBe(false)
  expect(part('name', 'error').textContent).toBe('Enter a value.')
  expect(input('name').getAttribute('aria-invalid')).toBe('true')
  expect(document.activeElement).toBe(input('name'))
  expect(events).toEqual([])

  edit('name', '<img src=x>')

  expect(part('name', 'error').hidden).toBe(true)

  save('name')

  expect(listing('name')).toBe('<img src=x>')
  expect(get('.ticket-listing [data-name]', HTMLElement).children).toHaveLength(0)
  expect(part('name', 'value').children).toHaveLength(0)
})

test('reconnection drops drafts and keeps committed history without duplicate listeners', () => {
  const { edit, input, listing, part, root, save, undo } = mount()
  const events = recordChanges(root)

  edit('venue', 'South')
  save('venue')
  edit('name', 'Draft')
  root.remove()

  expect(input('name').value).toBe('Type')
  expect(listing('name')).toBe('Type')
  expect(part('name', 'editor').hidden).toBe(true)

  document.body.append(root)

  expect(part('name', 'trigger').hidden).toBe(false)
  expect(undo().disabled).toBe(false)

  undo().click()

  expect(listing('venue')).toBe('North')
  expect(part('venue', 'value').textContent).toBe('North')
  expect(events).toEqual([
    { value: { name: 'Type', venue: 'South' }, reason: 'save' },
    { value: { name: 'Type', venue: 'North' }, reason: 'undo' }
  ])
})
