import { createLumenMotionGroupController, type LumenMotionGroupController } from '@santi020k/lumen-core'

import { getScopeActiveElement } from '../relationships.js'
import { queryScope } from '../scope.js'

const removeSelector = '[data-ui-tag-remove]'
const tagGroupSelector = '.ui-tag-group, [data-ui-tag-group]'

let nextTagMotionKey = 0

/** The remove button that takes focus once `button` goes away with its tag: the next one, or the last. */
const getNextRemoveButton = (root: HTMLElement, button: HTMLElement): HTMLElement | undefined => {
  const buttons = [...root.querySelectorAll<HTMLElement>(removeSelector)]
  const index = buttons.indexOf(button)

  return buttons[index + 1] ?? buttons[index - 1]
}

const focusTagGroup = (root: HTMLElement): void => {
  if (!root.hasAttribute('tabindex')) root.tabIndex = -1

  root.focus({ preventScroll: true })
}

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

  // Delegated, so tags the page adds later can be removed too, and a handler can cancel the click.
  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>(removeSelector) : null

    if (!button || event.defaultPrevented || button.closest(tagGroupSelector) !== root) return

    const tag = button.closest<HTMLElement>('[data-ui-tag], [role="listitem"]')

    if (tag) {
      const hadFocus = tag.contains(getScopeActiveElement(tag))
      const nextButton = getNextRemoveButton(root, button)

      removeTag(tag)

      // Removing the focused button would drop keyboard users back at the top of the page.
      if (hadFocus && nextButton) nextButton.focus({ preventScroll: true })
      else if (hadFocus) focusTagGroup(root)
    }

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

export const initTagGroups = (scope: ParentNode): void => {
  for (const root of queryScope(scope, tagGroupSelector)) bindTagGroups(root)
}
