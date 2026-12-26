export const lumenRichTextToggleCommands = Object.freeze([
  'bold',
  'italic',
  'strikeThrough',
  'subscript',
  'superscript',
  'underline',
  'insertOrderedList',
  'insertUnorderedList'
] as const)

export type LumenRichTextToggleCommand = (typeof lumenRichTextToggleCommands)[number]

export interface LumenRichTextCommandDetail {
  command: string
  executed: boolean
  value?: string
}

export interface LumenRichTextCommandRequest {
  command: string
  value?: string
}

export type LumenRichTextCommandRequestEvent = CustomEvent<LumenRichTextCommandDetail>

/** A canceled request belongs to the external engine, including unsuccessful commands. */
export const executeLumenRichTextCommand = (
  root: HTMLElement | null,
  request: LumenRichTextCommandRequest,
  fallback: () => boolean,
  commandHandler?: (request: LumenRichTextCommandRequest) => boolean
): boolean => {
  const detail: LumenRichTextCommandDetail = { ...request, executed: false }

  const event =
    typeof CustomEvent === 'undefined'
      ? undefined
      : new CustomEvent<LumenRichTextCommandDetail>('ui:editor-command-request', {
          bubbles: true,
          cancelable: true,
          detail
        })

  if (event && root) {
    root.dispatchEvent(event)

    if (event.defaultPrevented) return detail.executed
  }

  return commandHandler ? commandHandler(request) : fallback()
}

export interface LumenRichTextChangeDetail {
  html: string
  text: string
}

export interface LumenRichTextShortcutEvent {
  altKey: boolean
  code?: string
  ctrlKey: boolean
  key: string
  metaKey: boolean
  shiftKey: boolean
}

const toggleCommands = new Set<string>(lumenRichTextToggleCommands)

const shortcuts: Readonly<Record<string, string>> = {
  b: 'bold',
  i: 'italic',
  u: 'underline',
  z: 'undo'
}

const shiftedKeyShortcuts: Readonly<Record<string, string>> = {
  x: 'strikeThrough',
  z: 'redo'
}

// Shift changes the character a digit key produces (e.g. "&" or "*" on a US
// layout), so the list shortcuts must match the physical key via `code`
// rather than the layout-dependent shifted glyph in `key`.
const shiftedCodeShortcuts: Readonly<Record<string, string>> = {
  Digit7: 'insertOrderedList',
  Digit8: 'insertUnorderedList'
}

export const isLumenRichTextToggleCommand = (command: string): command is LumenRichTextToggleCommand =>
  toggleCommands.has(command)

export const getLumenRichTextShortcut = (event: LumenRichTextShortcutEvent): string | undefined => {
  if ((!event.ctrlKey && !event.metaKey) || event.altKey) return undefined

  const key = event.key.toLowerCase()

  if (!event.shiftKey) return Object.hasOwn(shortcuts, key) ? shortcuts[key] : undefined

  if (event.code && Object.hasOwn(shiftedCodeShortcuts, event.code)) return shiftedCodeShortcuts[event.code]

  return Object.hasOwn(shiftedKeyShortcuts, key) ? shiftedKeyShortcuts[key] : undefined
}

interface RichTextCommandDocument {
  execCommand?: (command: string, showUi?: boolean, value?: string) => boolean
  queryCommandState?: (command: string) => boolean
  queryCommandValue?: (command: string) => string
}

const editableSelector = '[data-ui-rich-text-editable], [contenteditable="true"]'

/** The value a toolbar control passes to its command: `data-ui-editor-value`, else a form control's own value. */
export const getLumenRichTextControlValue = (control: HTMLElement): string | undefined => {
  if (control.dataset.uiEditorValue !== undefined) return control.dataset.uiEditorValue

  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLSelectElement ||
    control instanceof HTMLTextAreaElement
  )
    return control.value

  return undefined
}

const syncControlState = (control: HTMLElement): void => {
  const commandDocument: RichTextCommandDocument = document
  const command = control.dataset.uiEditorCommand ?? ''
  const value = getLumenRichTextControlValue(control)
  let active = false

  if (isLumenRichTextToggleCommand(command)) {
    active = commandDocument.queryCommandState?.(command) ?? false

    control.setAttribute('aria-pressed', String(active))
  } else if (command === 'formatBlock' && value) {
    const currentValue = commandDocument.queryCommandValue?.(command).replaceAll(/[<>]/g, '').toLowerCase()

    active = currentValue === value.replaceAll(/[<>]/g, '').toLowerCase()
  }

  control.dataset.state = active ? 'on' : 'off'
}

/** Reflects the current selection on a toolbar, unless an external engine owns its state. */
export const syncLumenRichTextControls = (root: HTMLElement): void => {
  if (root.dataset.uiEditorNativeState === 'false') return

  for (const control of root.querySelectorAll<HTMLElement>('[data-ui-editor-command]')) syncControlState(control)
}

export const dispatchLumenRichTextChange = (root: HTMLElement): void => {
  const editable = root.querySelector<HTMLElement>(editableSelector)

  if (!editable) return

  const detail: LumenRichTextChangeDetail = {
    html: editable.innerHTML,
    text: editable.textContent
  }

  root.dispatchEvent(
    new CustomEvent<LumenRichTextChangeDetail>('ui:editor-change', {
      bubbles: true,
      detail
    })
  )
}

/** Runs a command on an editor root, reports it, then updates the toolbar and announces the change. */
export const runLumenRichTextEditorCommand = (root: HTMLElement, command: string, value?: string): boolean => {
  if (!command) return false

  const commandDocument: RichTextCommandDocument = document
  const request: LumenRichTextCommandRequest = { command, ...(value === undefined ? {} : { value }) }

  const executed = executeLumenRichTextCommand(root, request, () => {
    if (typeof commandDocument.execCommand !== 'function') return false

    return value === undefined
      ? commandDocument.execCommand(command)
      : commandDocument.execCommand(command, false, value)
  })

  root.dispatchEvent(
    new CustomEvent<LumenRichTextCommandDetail>('ui:editor-command', {
      bubbles: true,
      detail: { command, executed, ...(value === undefined ? {} : { value }) }
    })
  )

  syncLumenRichTextControls(root)

  dispatchLumenRichTextChange(root)

  return executed
}
