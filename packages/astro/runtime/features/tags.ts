import { createLumenMotionGroupController, type LumenMotionGroupController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

let nextTagMotionKey = 0

const bindTagGroups = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  root.dataset.uiBound = 'true'

  // Created on the first removal, so a group nobody edits never measures its tags.
  let motion: LumenMotionGroupController | undefined

  const removeTag = (tag: HTMLElement): void => {
    if (tag.parentElement !== root) {
      tag.remove()

      return
    }

    // The remaining tags close the gap while the removed one fades out.
    for (const item of root.querySelectorAll<HTMLElement>(':scope > :is([data-ui-tag], [role="listitem"])')) {
      if (item.dataset.uiMotionKey) continue

      nextTagMotionKey += 1

      item.dataset.uiMotionKey = `ui-tag-${nextTagMotionKey}`
    }

    motion ??= createLumenMotionGroupController(root)

    motion.update(() => {
      tag.remove()
    })
  }

  for (const button of root.querySelectorAll<HTMLElement>('[data-ui-tag-remove]')) {
    button.addEventListener('click', () => {
      const tag = button.closest<HTMLElement>('[data-ui-tag], [role="listitem"]')

      if (tag) removeTag(tag)

      root.dispatchEvent(
        new CustomEvent('ui:tag-remove', {
          bubbles: true,
          detail: {
            value: tag?.dataset.value ?? tag?.textContent.trim()
          }
        })
      )
    })
  }
}

export const initTagGroups = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '.ui-tag-group, [data-ui-tag-group]')) bindTagGroups(root)
}
