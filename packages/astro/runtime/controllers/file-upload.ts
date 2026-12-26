import { blockLumenDisabledFileDrag, dropLumenFiles } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const renderers = new WeakMap<HTMLInputElement, () => void>()
const resetRoots = new WeakSet<Node>()

const isQueryRoot = (root: Node): root is Document | DocumentFragment | Element =>
  'querySelectorAll' in root && typeof root.querySelectorAll === 'function'

const bindResets = (input: HTMLInputElement): void => {
  const scope = input.getRootNode()

  if (!isQueryRoot(scope) || resetRoots.has(scope)) return

  resetRoots.add(scope)

  scope.addEventListener(
    'reset',
    event => {
      // Wait for the native reset default action.
      setTimeout(() => {
        if (event.defaultPrevented) return

        for (const current of scope.querySelectorAll<HTMLInputElement>('[data-ui-file-upload-input]')) {
          if (current.isConnected && current.form === event.target) renderers.get(current)?.()
        }
      })
    },
    { capture: true }
  )
}

export const initFileUploadControllers = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-file-upload]')) {
    const input = root.querySelector<HTMLInputElement>('[data-ui-file-upload-input]')

    if (!input) continue

    bindResets(input)

    if (root.dataset.uiBound === 'true') continue

    root.dataset.uiBound = 'true'

    const files = root.querySelector<HTMLElement>('[data-ui-file-upload-files]')

    const getSummary = (): string => {
      const count = input.files?.length ?? 0

      if (count < 2) return input.files?.[0]?.name ?? ''

      return (root.dataset.uiSelectedFilesLabel ?? '{count} files selected').replaceAll('{count}', String(count))
    }

    const renderFiles = (rejected = false): void => {
      root.dataset.state = input.files?.length ? 'selected' : 'idle'

      if (!files) return

      const rejection = root.dataset.uiRejectedFilesLabel ?? 'Files of other types were not added'

      files.textContent = [getSummary(), rejected && rejection].filter(Boolean).join('. ')
    }

    input.addEventListener('change', () => {
      renderFiles()
    })

    renderers.set(input, renderFiles)

    root.addEventListener('dragover', event => {
      if (blockLumenDisabledFileDrag(input, event)) return

      event.preventDefault()

      root.dataset.state = 'drag-over'
    })

    root.addEventListener('dragleave', event => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return

      root.dataset.state = input.files?.length ? 'selected' : 'idle'
    })

    root.addEventListener('drop', event => {
      if (blockLumenDisabledFileDrag(input, event)) return

      event.preventDefault()

      renderFiles(dropLumenFiles(input, event.dataTransfer?.files).rejected)
    })

    renderFiles()
  }
}
