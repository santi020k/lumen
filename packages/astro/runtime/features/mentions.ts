import { insertLumenMention, matchLumenMention } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

import { getLoopedIndex, shouldIgnoreKeydown } from './shared.js'

const bindMentions = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  const input = root.querySelector<HTMLTextAreaElement>('[data-ui-mentions-input]')
  const list = root.querySelector<HTMLElement>('[data-ui-mentions-list]')

  if (!input || !list) return

  root.dataset.uiBound = 'true'

  const trigger = root.dataset.uiMentionsTrigger ?? '@'
  const options = [...list.querySelectorAll<HTMLButtonElement>('[data-ui-mentions-option]')]
  const navigableOptions = (): HTMLButtonElement[] =>
    options.filter(option => !option.matches(':disabled') && !option.closest('[hidden], [inert]'))
  let activeOption: HTMLButtonElement | undefined

  for (const option of options) {
    option.tabIndex = -1
  }

  const setActive = (index: number): void => {
    const visibleOptions = navigableOptions()

    const activeIndex = visibleOptions.length && index >= 0 ? Math.min(index, visibleOptions.length - 1) : -1

    activeOption = visibleOptions[activeIndex]

    for (const option of options) {
      option.setAttribute('aria-selected', option === activeOption ? 'true' : 'false')
    }

    if (activeOption?.id) input.setAttribute('aria-activedescendant', activeOption.id)
    else input.removeAttribute('aria-activedescendant')
  }

  const close = (): void => {
    list.hidden = true

    input.setAttribute('aria-expanded', 'false')

    setActive(-1)
  }

  const filter = (): void => {
    const match = matchLumenMention(input.value, input.selectionStart, trigger)

    if (!match) {
      close()

      return
    }

    const query = match.query.toLowerCase()

    for (const option of options) {
      const visible = (option.dataset.value ?? '').toLowerCase().startsWith(query)

      option.hidden = !visible
    }

    list.hidden = false

    const visibleCount = navigableOptions().length

    list.hidden = visibleCount === 0

    input.setAttribute('aria-expanded', visibleCount > 0 ? 'true' : 'false')

    setActive(0)
  }

  const insert = (value: string): void => {
    const next = insertLumenMention(input.value, input.selectionStart, trigger, value)

    input.value = next.text

    input.focus()

    input.setSelectionRange(next.caret, next.caret)

    close()

    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  const hasMentionAtCaret = (): boolean => Boolean(matchLumenMention(input.value, input.selectionStart, trigger))

  const insertOption = (option: HTMLButtonElement | undefined): void => {
    if (!option || option.matches(':disabled, [aria-disabled="true"]') || option.closest('[hidden], [inert]')) return

    if (input.matches(':disabled, [readonly], [aria-disabled="true"]')) return

    // The caret may have left the mention since the list was filtered.
    if (!hasMentionAtCaret()) {
      close()

      return
    }

    insert(option.dataset.value ?? '')
  }

  input.addEventListener('input', filter)

  // Moving the caret without typing changes which mention, if any, the list belongs to.
  input.addEventListener('click', filter)

  input.addEventListener('selectionchange', () => {
    if (input.ownerDocument.activeElement === input && !list.hidden) filter()
  })

  input.addEventListener('keyup', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') filter()
    else if (['Home', 'End', 'PageUp', 'PageDown'].includes(event.key) && list.hidden) filter()
  })

  input.addEventListener('keydown', event => {
    if (shouldIgnoreKeydown(event)) return

    if (event.key === 'Enter' && !list.hidden && !hasMentionAtCaret()) {
      close()

      return
    }

    const visibleOptions = navigableOptions()

    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault()

      close()
    } else if (['ArrowDown', 'ArrowUp', 'End', 'Home'].includes(event.key) && visibleOptions.length) {
      event.preventDefault()

      const nextIndex = getLoopedIndex(
        event.key,
        activeOption ? visibleOptions.indexOf(activeOption) : -1,
        visibleOptions.length,
        ['ArrowDown']
      )

      setActive(nextIndex)
    } else if (event.key === 'Enter' && activeOption && !list.hidden) {
      event.preventDefault()

      insertOption(activeOption)
    }
  })

  input.addEventListener('blur', () =>
    window.setTimeout(() => {
      if (!root.contains(root.ownerDocument.activeElement)) close()
    }, 120)
  )

  for (const option of options) {
    option.addEventListener('mousedown', event => {
      event.preventDefault()
    })

    option.addEventListener('click', event => {
      if (!event.defaultPrevented) insertOption(option)
    })
  }
}

export const initMentions = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-mentions]')) bindMentions(root)
}
