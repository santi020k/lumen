// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'

import {
  executeLumenRichTextCommand,
  getLumenRichTextControlValue,
  type LumenRichTextCommandRequestEvent,
  runLumenRichTextEditorCommand,
  syncLumenRichTextControls
} from './rich-text.js'

test('uses the browser fallback only when no external engine takes ownership', () => {
  const root = document.createElement('section')
  const fallback = vi.fn(() => true)
  const listener = vi.fn()

  root.addEventListener('ui:editor-command-request', listener)
  expect(executeLumenRichTextCommand(root, { command: 'bold' }, fallback)).toBe(true)
  expect(fallback).toHaveBeenCalledOnce()
  expect(listener).toHaveBeenCalledOnce()
})

test.each([true, false])('a canceled request returns %s without running browser or callback commands', executed => {
  const root = document.createElement('section')
  const fallback = vi.fn(() => true)
  const handler = vi.fn(() => true)

  root.addEventListener('ui:editor-command-request', event => {
    const request = event as LumenRichTextCommandRequestEvent

    expect(request.detail.command).toBe('createLink')
    expect(request.detail.value).toBe('https://santi020k.com')
    request.preventDefault()
    request.detail.executed = executed
  })
  expect(
    executeLumenRichTextCommand(root, { command: 'createLink', value: 'https://santi020k.com' }, fallback, handler)
  ).toBe(executed)
  expect(fallback).not.toHaveBeenCalled()
  expect(handler).not.toHaveBeenCalled()
})

test.each([true, false])('a callback owns the command even when its result is %s', executed => {
  const fallback = vi.fn(() => true)
  const handler = vi.fn(() => executed)

  expect(executeLumenRichTextCommand(null, { command: 'bold' }, fallback, handler)).toBe(executed)
  expect(handler).toHaveBeenCalledWith({ command: 'bold' })
  expect(fallback).not.toHaveBeenCalled()
})

const editor = (attributes = ''): HTMLElement => {
  document.body.innerHTML = `<section ${attributes}>
    <button data-ui-editor-command="bold"></button>
    <select data-ui-editor-command="formatBlock"><option value="h2" selected>Heading</option></select>
    <div contenteditable="true"><p>Hello <b>there</b></p></div>
  </section>`

  const root = document.querySelector('section')

  if (!root) throw new Error('Missing editor fixture')

  return root
}

test('reports an editor command, then its change, and ignores an empty command', () => {
  const root = editor()
  const events: [string, unknown][] = []

  for (const name of ['ui:editor-command', 'ui:editor-change'])
    root.addEventListener(name, event => {
      events.push([name, (event as CustomEvent<unknown>).detail])
    })

  expect(runLumenRichTextEditorCommand(root, '')).toBe(false)
  expect(events).toEqual([])
  expect(runLumenRichTextEditorCommand(root, 'formatBlock', 'h2')).toBe(false)
  expect(events).toEqual([
    ['ui:editor-command', { command: 'formatBlock', executed: false, value: 'h2' }],
    ['ui:editor-change', { html: '<p>Hello <b>there</b></p>', text: 'Hello there' }]
  ])
})

test('reads a control value from its data attribute before the control itself', () => {
  const select = editor().querySelector('select')

  if (!select) throw new Error('Missing select')

  expect(getLumenRichTextControlValue(select)).toBe('h2')
  select.dataset.uiEditorValue = 'h3'
  expect(getLumenRichTextControlValue(select)).toBe('h3')
  expect(getLumenRichTextControlValue(document.createElement('button'))).toBeUndefined()
})

test('marks toggles as pressed or not, and leaves state to an external engine', () => {
  const root = editor()
  const external = editor('data-ui-editor-native-state="false"')

  syncLumenRichTextControls(root)
  expect(root.querySelector('button')?.getAttribute('aria-pressed')).toBe('false')
  expect(root.querySelector('select')?.dataset.state).toBe('off')
  syncLumenRichTextControls(external)
  expect(external.querySelector('button')?.hasAttribute('aria-pressed')).toBe(false)
})
