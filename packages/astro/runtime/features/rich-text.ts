import {
  dispatchLumenRichTextChange,
  getLumenRichTextControlValue,
  getLumenRichTextShortcut,
  runLumenRichTextEditorCommand,
  syncLumenRichTextControls
} from '@santi020k/lumen-core/rich-text'

import { queryScope } from '../scope.js'

const richTextEditorContentSelector = '[data-ui-rich-text-editable], [contenteditable="true"]'

const bindRichTextEditors = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  root.dataset.uiBound = 'true'

  for (const control of root.querySelectorAll<HTMLElement>('[data-ui-editor-command]')) {
    const execute = () => {
      runLumenRichTextEditorCommand(root, control.dataset.uiEditorCommand ?? '', getLumenRichTextControlValue(control))
    }

    if (control instanceof HTMLSelectElement) control.addEventListener('change', execute)
    else control.addEventListener('click', execute)
  }

  root.addEventListener('keydown', event => {
    if (!(event.target instanceof HTMLElement) || !event.target.closest(richTextEditorContentSelector)) return

    const command = getLumenRichTextShortcut(event)

    if (!command) return

    event.preventDefault()

    runLumenRichTextEditorCommand(root, command)
  })

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLElement) || !event.target.closest(richTextEditorContentSelector)) return

    syncLumenRichTextControls(root)

    dispatchLumenRichTextChange(root)
  })

  root.addEventListener('keyup', () => {
    syncLumenRichTextControls(root)
  })

  root.addEventListener('mouseup', () => {
    syncLumenRichTextControls(root)
  })

  syncLumenRichTextControls(root)
}

export const initRichTextEditors = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-rich-text-editor]')) bindRichTextEditors(root)
}
