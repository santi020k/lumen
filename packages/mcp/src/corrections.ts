/**
 * Safe replacement suggestions for names an agent invented: a component, prop or task that is close to
 * a real one. Every helper is bounded and linear in the candidate list, because names come from
 * uncontrolled input.
 */

/** Longer names are never close to a catalog name, and comparing them would only cost time. */
export const maxCorrectionNameLength = 64

/** Most edits a near miss may need; a prop or component name further away is a different name. */
const maxCorrectionDistance = 2

/** Names this short are too easy to match by accident, such as `id` against `as`. */
const minCorrectionNameLength = 4

const foldCase = (value: string): string => value.toLowerCase()

/**
 * Levenshtein distance between two short names, or `limit + 1` once it is certainly above `limit`.
 * Two rolling rows keep memory linear; callers keep both names under `maxCorrectionNameLength`.
 */
export const editDistance = (left: string, right: string, limit = maxCorrectionDistance): number => {
  if (Math.abs(left.length - right.length) > limit) return limit + 1

  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)

  for (let row = 1; row <= left.length; row++) {
    const current = [row]
    let rowMinimum = row

    for (let column = 1; column <= right.length; column++) {
      const cost = left.charAt(row - 1) === right.charAt(column - 1) ? 0 : 1
      const value = Math.min(
        (previous[column] ?? row) + 1,
        (current[column - 1] ?? row) + 1,
        (previous[column - 1] ?? row) + cost
      )

      current.push(value)
      rowMinimum = Math.min(rowMinimum, value)
    }

    if (rowMinimum > limit) return limit + 1

    previous = current
  }

  return previous[right.length] ?? limit + 1
}

/** Short names allow one edit, so `side` never corrects to `size` by accident; longer names allow two. */
const allowedDistance = (name: string): number => (name.length < 6 ? 1 : maxCorrectionDistance)

/**
 * The candidates within one edit (short names) or two edits of `name`, ignoring case, closest first
 * and then alphabetical. A candidate that equals `name` is not a correction, so it is never returned.
 */
export const nearestNames = (name: string, candidates: Iterable<string>, limit = 3): string[] => {
  if (name.length < minCorrectionNameLength || name.length > maxCorrectionNameLength) return []

  const target = foldCase(name)
  const allowed = allowedDistance(name)
  const scored: { distance: number; name: string }[] = []
  const seen = new Set<string>()

  for (const candidate of candidates) {
    if (candidate === name || seen.has(candidate) || candidate.length > maxCorrectionNameLength) continue

    seen.add(candidate)

    const distance = editDistance(target, foldCase(candidate), allowed)

    if (distance <= allowed) scored.push({ distance, name: candidate })
  }

  return scored
    .sort((left, right) => left.distance - right.distance || left.name.localeCompare(right.name))
    .slice(0, limit)
    .map(entry => entry.name)
}

/**
 * HTML and framework attributes any component accepts. A near miss of one of these, such as `tittle`,
 * is a typo the browser handles, not an invented Lumen prop, so the prop check leaves them alone.
 */
export const passThroughAttributes = new Set([
  'accept',
  'action',
  'alt',
  'as',
  'autocomplete',
  'autoComplete',
  'autofocus',
  'autoFocus',
  'checked',
  'children',
  'cite',
  'class',
  'className',
  'colSpan',
  'colspan',
  'cols',
  'contentEditable',
  'dangerouslySetInnerHTML',
  'datetime',
  'dateTime',
  'decoding',
  'defaultChecked',
  'defaultValue',
  'dir',
  'disabled',
  'download',
  'draggable',
  'enterKeyHint',
  'for',
  'form',
  'headers',
  'height',
  'hidden',
  'href',
  'htmlFor',
  'id',
  'inert',
  'inputMode',
  'inputmode',
  'key',
  'label',
  'lang',
  'list',
  'loading',
  'max',
  'maxLength',
  'maxlength',
  'media',
  'method',
  'min',
  'minLength',
  'minlength',
  'multiple',
  'name',
  'nonce',
  'open',
  'pattern',
  'placeholder',
  'popover',
  'popoverTarget',
  'popovertarget',
  'poster',
  'readonly',
  'readOnly',
  'ref',
  'rel',
  'required',
  'reversed',
  'role',
  'rowSpan',
  'rows',
  'rowspan',
  'scope',
  'selected',
  'size',
  'sizes',
  'slot',
  'span',
  'spellCheck',
  'spellcheck',
  'src',
  'srcSet',
  'srcset',
  'start',
  'step',
  'style',
  'suppressHydrationWarning',
  'tabIndex',
  'tabindex',
  'target',
  'title',
  'translate',
  'type',
  'value',
  'width',
  'wrap'
])

/** DOM events any element dispatches; `onClick` near a contract's `onClose` is still a click handler. */
const domEvents = new Set([
  'animationend',
  'beforeinput',
  'blur',
  'change',
  'click',
  'contextmenu',
  'dblclick',
  'drag',
  'dragend',
  'dragenter',
  'dragleave',
  'dragover',
  'dragstart',
  'drop',
  'error',
  'focus',
  'input',
  'invalid',
  'keydown',
  'keypress',
  'keyup',
  'load',
  'mousedown',
  'mouseenter',
  'mouseleave',
  'mousemove',
  'mouseout',
  'mouseover',
  'mouseup',
  'pointerdown',
  'pointerenter',
  'pointerleave',
  'pointermove',
  'pointerup',
  'reset',
  'scroll',
  'select',
  'submit',
  'toggle',
  'touchend',
  'touchmove',
  'touchstart',
  'transitionend',
  'wheel'
])

const isDomEventHandler = (name: string): boolean => {
  const event = name.startsWith('on') ? name.slice(2).toLowerCase() : ''
  const bare = event.endsWith('capture') ? event.slice(0, -'capture'.length) : event

  return domEvents.has(bare)
}

/** Attributes the browser or framework owns: aria-*, data-*, DOM events and namespaced directives such as client:load. */
export const isPassThroughAttribute = (name: string): boolean =>
  passThroughAttributes.has(name) ||
  name.startsWith('aria-') ||
  name.startsWith('data-') ||
  name.includes(':') ||
  isDomEventHandler(name)
