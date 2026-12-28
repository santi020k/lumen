import {
  chooseStarterTheme,
  hasStarterPalette,
  readStarterTheme,
  resetStarterPalette,
  toggleStarterMode
} from './theme'

/**
 * The ⌘K command menu in `src/components/CommandMenu.astro`. Lumen's Command runtime hides the options
 * that don't match the query; this script opens the dialog from the shortcut or the header trigger, moves
 * the active option with the arrow keys, runs it with Enter, and keeps the group headings, empty state,
 * and result count in step with the filter.
 */

const dialog = document.querySelector('#starter-command')
const trigger = document.querySelector('#starter-command-trigger')
const input = document.querySelector('#starter-command-input')
const list = document.querySelector('#starter-command-list')
const body = document.querySelector('[data-starter-command-body]')
const status = document.querySelector('#starter-command-status')
const empty = document.querySelector('[data-starter-command-empty]')

/** Input types that take a click or a choice rather than typed text. */
const nonTextInputTypes = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit'
])

/** The shortcut belongs to whatever field has focus while someone is typing in it. */
const isTextEntry = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false

  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true

  return target instanceof HTMLInputElement && !nonTextInputTypes.has(target.type)
}

const isShortcut = (event: KeyboardEvent): boolean =>
  (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && (event.key === 'k' || event.key === 'K')

const resultCount = (count: number): string => {
  if (count === 0) return 'No results'

  return count === 1 ? '1 result' : `${count} results`
}

/** Root-relative paths compare without a trailing slash, so `/blog/` and `/blog` match. */
const normalizePath = (path: string): string => (path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path)

const setUp = () => {
  if (
    !(dialog instanceof HTMLDialogElement) ||
    !(trigger instanceof HTMLButtonElement) ||
    !(input instanceof HTMLInputElement) ||
    !(list instanceof HTMLElement) ||
    !(body instanceof HTMLElement) ||
    !(status instanceof HTMLElement) ||
    !(empty instanceof HTMLElement)
  ) {
    return
  }

  const options = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'))
  const groups = Array.from(list.querySelectorAll<HTMLElement>('[data-starter-command-group]'))
  const themeOptions = options.filter(option => option.dataset.starterCommandTheme !== undefined)
  const linkOptions = options.filter((option): option is HTMLAnchorElement => option instanceof HTMLAnchorElement)
  const resetOption = options.find(option => option.dataset.starterCommandAction === 'reset-palette')
  const modeLabel = list.querySelector<HTMLElement>('[data-starter-command-mode-label]')
  const emptyQuery = empty.querySelector<HTMLElement>('[data-starter-command-query]')
  const shortcut = trigger.querySelector<HTMLElement>('[data-starter-command-shortcut]')

  // Page buttons that open the same menu, such as the search action on the 404 page.
  const pageOpeners = Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-starter-command-open]'))
  const isApple = navigator.userAgent.includes('Mac')

  let active: HTMLElement | undefined
  let returnTarget: HTMLElement | undefined
  let opener: HTMLElement | undefined
  let paletteActive = false
  let statusTimer: number | undefined

  const visibleOptions = () => options.filter(option => !option.hidden)

  /** Scrolls the list just enough to show an option, and its group heading when it leads the group. */
  const reveal = (option: HTMLElement) => {
    const group = option.closest<HTMLElement>('[data-starter-command-group]')
    const leadsGroup = group?.querySelector('[role="option"]:not([hidden])') === option
    const heading = leadsGroup ? group?.querySelector<HTMLElement>('.starter-command-heading') : undefined
    const box = body.getBoundingClientRect()
    const top = (heading ?? option).getBoundingClientRect().top
    const { bottom } = option.getBoundingClientRect()

    if (top < box.top) body.scrollTop -= box.top - top
    else if (bottom > box.bottom) body.scrollTop += bottom - box.bottom
  }

  const setActive = (next: HTMLElement | undefined, scroll: boolean) => {
    if (active && active !== next) active.setAttribute('aria-selected', 'false')

    active = next

    if (!next) {
      input.removeAttribute('aria-activedescendant')

      return
    }

    next.setAttribute('aria-selected', 'true')

    input.setAttribute('aria-activedescendant', next.id)

    if (scroll) reveal(next)
  }

  const writeStatus = (count: number) => {
    window.clearTimeout(statusTimer)

    status.textContent = resultCount(count)
  }

  /** Waits for a pause in typing, so screen readers hear one count instead of one per key. */
  const announce = (count: number) => {
    window.clearTimeout(statusTimer)

    statusTimer = window.setTimeout(() => {
      status.textContent = resultCount(count)
    }, 300)
  }

  /** Runs after Lumen's filter has set `hidden` on each option. Returns the number of results. */
  const sync = (): number => {
    if (resetOption && !paletteActive) resetOption.hidden = true

    const visible = visibleOptions()

    for (const group of groups) group.hidden = !group.querySelector('[role="option"]:not([hidden])')

    empty.hidden = visible.length > 0

    if (emptyQuery) emptyQuery.textContent = input.value.trim()

    body.scrollTop = 0

    setActive(visible[0], false)

    return visible.length
  }

  /** Reads the state that may have changed since the menu last opened. */
  const refresh = () => {
    const { family, mode } = readStarterTheme()

    for (const option of themeOptions) {
      if (option.dataset.starterCommandTheme === family) option.setAttribute('aria-current', 'true')
      else option.removeAttribute('aria-current')
    }

    if (modeLabel) modeLabel.textContent = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

    paletteActive = hasStarterPalette()

    if (resetOption) resetOption.hidden = !paletteActive
  }

  const open = () => {
    if (dialog.open) return

    returnTarget = document.activeElement instanceof HTMLElement ? document.activeElement : undefined

    refresh()

    input.value = ''

    // Lumen's Command runtime listens for `input` on the field and shows every option again.
    input.dispatchEvent(new Event('input', { bubbles: true }))

    dialog.showModal()

    input.focus()

    writeStatus(visibleOptions().length)
  }

  const close = () => {
    if (dialog.open) dialog.close()
  }

  const activate = (option: HTMLElement, event?: MouseEvent) => {
    if (option instanceof HTMLAnchorElement) {
      // A modified click opens the page in a new tab or window, so the menu stays open.
      if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)) return

      close()

      return
    }

    const theme = option.dataset.starterCommandTheme
    const action = option.dataset.starterCommandAction

    if (theme !== undefined) chooseStarterTheme(theme)
    else if (action === 'mode') toggleStarterMode()
    else if (action === 'reset-palette') resetStarterPalette()

    close()
  }

  const move = (step: 1 | -1) => {
    const visible = visibleOptions()

    if (visible.length === 0) return

    const index = active ? visible.indexOf(active) : -1
    let next = index + step

    if (index < 0) next = step === 1 ? 0 : visible.length - 1
    else if (next < 0) next = visible.length - 1
    else if (next >= visible.length) next = 0

    setActive(visible[next], true)
  }

  // Lumen's runtime filters on the field itself. This listener sits on an ancestor, so it always runs after.
  dialog.addEventListener('input', event => {
    if (event.target !== input) return

    announce(sync())
  })

  input.addEventListener('keydown', event => {
    if (event.isComposing) return

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()

      move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter') {
      event.preventDefault()

      active?.click()
    }
  })

  // Keep focus in the field while a pointer chooses an option or presses between options.
  body.addEventListener('mousedown', event => {
    // A press on the scrollbar keeps its default, so the list can still be dragged.
    if (event.target === body && event.offsetX >= body.clientWidth) return

    event.preventDefault()
  })

  list.addEventListener('pointermove', event => {
    const option = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="option"]') : null

    if (option && option !== active && !option.hidden) setActive(option, false)
  })

  list.addEventListener('click', event => {
    const option = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="option"]') : null

    if (option) activate(option, event)
  })

  dialog.addEventListener('close', () => {
    window.clearTimeout(statusTimer)

    // A page button gets focus back. On phones the header trigger sits in the collapsed menu, so focus
    // goes back where it was instead.
    const isShown = (element: HTMLElement | undefined) => element !== undefined && element.getClientRects().length > 0
    let target = returnTarget

    if (opener && opener !== trigger && isShown(opener)) target = opener
    else if (isShown(trigger)) target = trigger

    if (target?.isConnected) target.focus({ preventScroll: true })

    returnTarget = undefined
    opener = undefined
  })

  trigger.addEventListener('click', () => {
    opener = trigger
    open()
  })

  for (const button of pageOpeners) {
    button.addEventListener('click', () => {
      opener = button
      open()
    })

    button.setAttribute('aria-keyshortcuts', isApple ? 'Meta+K' : 'Control+K')
    button.hidden = false
  }

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.repeat || !isShortcut(event)) return

    if (dialog.open) {
      event.preventDefault()

      close()

      return
    }

    // Leave the keys to a field someone is typing in, and to any other open dialog.
    if (isTextEntry(event.target) || document.querySelector('dialog[open]')) return

    event.preventDefault()

    open()
  })

  const currentPath = normalizePath(window.location.pathname)

  for (const option of linkOptions) {
    if (normalizePath(option.pathname) === currentPath) option.setAttribute('aria-current', 'page')
  }

  if (shortcut) shortcut.textContent = isApple ? '⌘K' : 'Ctrl K'

  trigger.setAttribute('aria-keyshortcuts', isApple ? 'Meta+K' : 'Control+K')

  trigger.hidden = false
}

setUp()
