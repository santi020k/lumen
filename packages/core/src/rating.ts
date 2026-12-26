import { getLumenDirectionalKey } from './direction.js'
import { formatLumenMessageTemplate } from './message-template.js'

export interface LumenRatingController {
  destroy: () => void
  sync: () => void
}

export const lumenRatingDefaults = { max: 5, starLabel: 'Rate {star} out of {max}' } as const

const starSelector = '.ui-rating__star'
const inputSelector = '[data-ui-rating-input]'

/** The accessible name of one star; an empty template falls back to the default one. */
export const formatLumenRatingStarLabel = (template: string | undefined, star: number, max: number): string =>
  formatLumenMessageTemplate(template?.trim() ? template : lumenRatingDefaults.starLabel, { max, star })

/** The star a key selects, moving like native radio buttons, or undefined when the key does nothing. */
export const getLumenRatingKeyStar = (
  root: HTMLElement,
  key: string,
  star: number,
  max: number
): number | undefined => {
  switch (getLumenDirectionalKey(root, key)) {
    case 'ArrowDown':
    case 'ArrowRight':
      return star >= max ? 1 : star + 1
    case 'ArrowLeft':
    case 'ArrowUp':
      return star <= 1 ? max : star - 1
    case 'End':
      return max
    case 'Home':
      return 1
    default:
      return undefined
  }
}

const parseRatingValue = (value: string | null | undefined): number => {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

const setAttribute = (element: Element, name: string, value: string | null): void => {
  if (element.getAttribute(name) === value) return

  if (value === null) element.removeAttribute(name)
  else element.setAttribute(name, value)
}

const isReadonlyRating = (root: HTMLElement): boolean =>
  root.dataset.readonly === 'true' || (root.getAttribute('readonly') ?? 'false') !== 'false'

const syncStar = (star: HTMLButtonElement, position: number, value: number, isReadonly: boolean): void => {
  const checked = Math.floor(value)
  // One tab stop: the selected star, or the first one while nothing is selected.
  const tabIndex = position === Math.max(1, checked) ? '0' : '-1'

  setAttribute(star, 'data-active', String(position <= value))

  setAttribute(star, 'role', isReadonly ? null : 'radio')

  setAttribute(star, 'aria-checked', isReadonly ? null : String(position === checked))

  setAttribute(star, 'tabindex', isReadonly ? null : tabIndex)

  star.disabled = isReadonly
}

/** Submits the score under the control's name. An empty rating submits nothing, like empty radio buttons. */
const syncFormValue = (root: HTMLElement, value: number): void => {
  const name = root.getAttribute('name')
  let input = root.querySelector<HTMLInputElement>(inputSelector)

  if (!input) {
    if (!name) return

    input = root.ownerDocument.createElement('input')

    input.type = 'hidden'

    input.dataset.uiRatingInput = ''

    root.append(input)
  }

  if (name) input.name = name

  input.value = String(value)

  input.disabled = value <= 0
}

/**
 * Runs a rendered Rating as one radio group: a click or an arrow key selects a star, the score is
 * submitted under the control's name, and an accepted form reset restores the first score. A read-only
 * rating is exposed as an image with a text alternative.
 */
export const createLumenRatingController = (root: HTMLElement): LumenRatingController => {
  const listeners = new AbortController()
  const { signal } = listeners
  const getStars = (): HTMLButtonElement[] => [...root.querySelectorAll<HTMLButtonElement>(starSelector)]
  const getValue = (stars: readonly HTMLButtonElement[]): number =>
    Math.min(parseRatingValue(root.dataset.value ?? root.getAttribute('value')), stars.length)
  const describe = (stars: readonly HTMLButtonElement[]): string => `${getValue(stars)} out of ${stars.length}`
  const initialValue = root.getAttribute('value') ?? root.dataset.value ?? '0'
  let generatedLabel = describe(getStars())

  const syncRoot = (stars: readonly HTMLButtonElement[], isReadonly: boolean): void => {
    const role = root.getAttribute('role')
    const label = root.getAttribute('aria-label')

    // A role or name written by the page stays as it is.
    if (role === null || role === 'img' || role === 'radiogroup') {
      setAttribute(root, 'role', isReadonly ? 'img' : 'radiogroup')
    }

    if ((label === null || label === generatedLabel) && !root.hasAttribute('aria-labelledby')) {
      generatedLabel = describe(stars)

      setAttribute(root, 'aria-label', isReadonly ? generatedLabel : null)
    }
  }

  const sync = (): void => {
    const stars = getStars()
    const value = getValue(stars)
    const isReadonly = isReadonlyRating(root)

    syncRoot(stars, isReadonly)

    for (const [index, star] of stars.entries()) syncStar(star, index + 1, value, isReadonly)

    syncFormValue(root, value)
  }

  const select = (stars: readonly HTMLButtonElement[], value: number): void => {
    if (value === getValue(stars)) return

    root.dataset.value = String(value)

    sync()

    root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value } }))
  }

  const getEventStar = (event: Event, stars: readonly HTMLButtonElement[]): number =>
    stars.findIndex(star => event.composedPath().includes(star)) + 1

  root.addEventListener(
    'click',
    event => {
      const stars = getStars()
      const star = getEventStar(event, stars)

      if (star && !event.defaultPrevented && !isReadonlyRating(root)) select(stars, star)
    },
    { signal }
  )

  root.addEventListener(
    'keydown',
    event => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return

      const stars = getStars()
      const star = getEventStar(event, stars)
      const next = star ? getLumenRatingKeyStar(root, event.key, star, stars.length) : undefined

      if (next === undefined || isReadonlyRating(root)) return

      event.preventDefault()

      select(stars, next)

      stars[next - 1]?.focus()
    },
    { signal }
  )

  root.closest('form')?.addEventListener(
    'reset',
    event => {
      globalThis.setTimeout(() => {
        if (event.defaultPrevented || signal.aborted || !root.isConnected) return

        root.dataset.value = initialValue

        sync()
      })
    },
    { signal }
  )

  // The page can also set a score, lock the rating or replace its stars.
  const observer = new MutationObserver(sync)

  observer.observe(root, {
    attributeFilter: ['data-readonly', 'data-value', 'name', 'readonly'],
    attributes: true,
    childList: true
  })

  sync()

  return {
    destroy: () => {
      listeners.abort()

      observer.disconnect()
    },
    sync
  }
}
