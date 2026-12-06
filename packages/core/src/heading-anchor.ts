import { decodeLumenAnchorFragment } from './anchor.js'
import { formatLumenMessageTemplate } from './message-template.js'

/** Heading levels that take a section permalink. The page title (h1) does not. */
export type LumenHeadingAnchorLevel = 2 | 3 | 4 | 5 | 6

/** Default copy. `{heading}` is replaced with the section name. */
export const lumenHeadingAnchorDefaults = {
  copiedLabel: 'Link copied',
  copyLabel: 'Copy link to section: {heading}',
  errorLabel: 'Could not copy the link',
  linkLabel: 'Link to section: {heading}'
} as const

const levels: readonly LumenHeadingAnchorLevel[] = [2, 3, 4, 5, 6]

/** Coerces untrusted input to a supported heading level; anything else is 2. */
export const normalizeLumenHeadingAnchorLevel = (value: unknown): LumenHeadingAnchorLevel => {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value

  return levels.find(level => level === number) ?? 2
}

/** The same-document fragment for a heading id, or `undefined` for an empty id. */
export const resolveLumenHeadingAnchorHref = (id: string): string | undefined => {
  const trimmed = id.trim()

  return trimmed ? `#${encodeURIComponent(trimmed)}` : undefined
}

/** The absolute URL of a section: `base` without its fragment, plus the heading id. */
export const resolveLumenHeadingAnchorUrl = (id: string, base: string): string | undefined => {
  const href = resolveLumenHeadingAnchorHref(id)

  if (href === undefined) return undefined

  try {
    const url = new URL(base)

    url.hash = href.slice(1)

    return url.href
  } catch {
    return undefined
  }
}

/** Fills `{heading}` in a label template; empty templates fall back to `fallback`. */
export const formatLumenHeadingAnchorLabel = (
  template: string | undefined,
  heading: string,
  fallback: string = lumenHeadingAnchorDefaults.linkLabel
): string => formatLumenMessageTemplate(template?.trim() ? template : fallback, { heading: heading.trim() })

const entities: readonly (readonly [string, string])[] = [
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&#39;', "'"],
  ['&#x27;', "'"],
  ['&nbsp;', ' ']
]

const isTagStart = (code: number): boolean =>
  (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 47 || code === 33 || code === 63

const isSpace = (character: string): boolean =>
  character === ' ' || character === '\n' || character === '\t' || character === '\r' || character === '\f'

/**
 * Plain text of rendered heading HTML, for accessible names. One linear pass: tags are dropped
 * (an unterminated tag drops the rest), a few common entities are decoded, and whitespace runs
 * collapse to one space. Not a sanitizer: the result is only ever used as text.
 */
export const lumenHeadingAnchorTextFromHtml = (html: string): string => {
  let result = ''
  let pendingSpace = false
  let index = 0

  const push = (text: string): void => {
    if (isSpace(text)) {
      pendingSpace = result.length > 0

      return
    }

    if (pendingSpace) result += ' '

    pendingSpace = false

    result += text
  }

  while (index < html.length) {
    const character = html.charAt(index)

    if (character === '<' && isTagStart(html.charCodeAt(index + 1))) {
      const close = html.indexOf('>', index + 1)

      if (close < 0) break

      index = close + 1

      continue
    }

    if (character === '&') {
      const entity = entities.find(([name]) => html.startsWith(name, index))

      if (entity) {
        push(entity[1])

        index += entity[0].length

        continue
      }
    }

    push(character)

    index += 1
  }

  return result
}

const copySelector = '.ui-heading-anchor__copy'
const linkSelector = '[data-slot="heading-anchor-link"]'
const rootSelector = '[data-ui-heading-anchor], lumen-heading-anchor'

export interface LumenHeadingAnchorEnhanceOptions {
  /** Attribute the copy control reads its value from: `data-copy-value` (Astro) or `value` (Elements). */
  valueAttribute?: string
}

/**
 * Enhances rendered HeadingAnchor markup: reveals the CopyButton and, right before each copy, points
 * it at the section's absolute URL so it follows the current location. Returns a cleanup that hides
 * the copy control again. Copying itself stays with CopyButton.
 */
export const enhanceLumenHeadingAnchor = (
  root: HTMLElement,
  options: LumenHeadingAnchorEnhanceOptions = {}
): (() => void) => {
  const owns = (element: Element): boolean => element.closest(rootSelector) === root
  const copy = Array.from(root.querySelectorAll<HTMLElement>(copySelector)).find(owns)
  const link = Array.from(root.querySelectorAll<HTMLAnchorElement>(linkSelector)).find(owns)

  if (!copy || !link) return () => undefined

  const attribute = options.valueAttribute ?? 'data-copy-value'
  const abort = new AbortController()

  const refresh = (): void => {
    const view = root.ownerDocument.defaultView
    const href = link.getAttribute('href') ?? ''
    const id = href.startsWith('#') ? decodeLumenAnchorFragment(href.slice(1)) : ''
    const url = view ? resolveLumenHeadingAnchorUrl(id, view.location.href) : undefined

    if (url !== undefined && copy.getAttribute(attribute) !== url) copy.setAttribute(attribute, url)
  }

  refresh()

  copy.hidden = false

  // Capture runs before CopyButton's own click handler reads the value.
  root.addEventListener(
    'click',
    event => {
      if (event.target instanceof Node && copy.contains(event.target)) refresh()
    },
    { capture: true, signal: abort.signal }
  )

  return () => {
    abort.abort()

    copy.hidden = true
  }
}
