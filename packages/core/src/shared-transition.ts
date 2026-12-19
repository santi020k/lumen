/** The view-transition class every Lumen shared element carries, so one rule times all their morphs. */
export const lumenSharedTransitionClass = 'ui-shared'

/** The longest accepted name. Longer input is rejected rather than cut, so two names never collide. */
export const lumenTransitionNameMaxLength = 128

const reservedTransitionNames = new Set([
  'auto',
  'default',
  'inherit',
  'initial',
  'match-element',
  'none',
  'revert',
  'revert-layer',
  'unset'
])

const isDigit = (code: number): boolean => code >= 48 && code <= 57

const isNameCharacter = (code: number): boolean =>
  isDigit(code) ||
  (code >= 65 && code <= 90) ||
  (code >= 97 && code <= 122) ||
  code === 45 ||
  code === 95 ||
  code >= 0x80

/**
 * Turns a shared-element name into a CSS `<custom-ident>` for `view-transition-name`. Characters
 * other than letters, digits, `-`, `_` and non-ASCII become `-`, so `product/42` names the element
 * `product-42`. A name that can't start an identifier, such as `42`, gains a `ui-` prefix. Empty,
 * reserved and over-long names return undefined.
 */
export const normalizeLumenTransitionName = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined

  const trimmed = value.trim()

  if (!trimmed || trimmed.length > lumenTransitionNameMaxLength) return undefined

  let name = ''

  for (const character of trimmed) name += isNameCharacter(character.codePointAt(0) ?? 0) ? character : '-'

  const first = name.charCodeAt(0)
  const startsBadly = isDigit(first) || (first === 45 && (name.length === 1 || isDigit(name.charCodeAt(1))))
  const ident = startsBadly ? `ui-${name}` : name

  return reservedTransitionNames.has(ident.toLowerCase()) ? undefined : ident
}

/** Inline declarations that make an element a shared element across view transitions. */
export interface LumenTransitionStyle {
  'view-transition-class': typeof lumenSharedTransitionClass
  'view-transition-name': string
}

/** The declarations for a shared-element name, or undefined when the name is unusable. */
export const resolveLumenTransitionStyle = (name: unknown): LumenTransitionStyle | undefined => {
  const ident = normalizeLumenTransitionName(name)

  return ident ? { 'view-transition-class': lumenSharedTransitionClass, 'view-transition-name': ident } : undefined
}

const isStyleRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Adds a shared-element name to a style value written as a string or an object, as Astro accepts.
 * The element's own declarations come last, so an explicit `view-transition-name` still wins.
 */
export const mergeLumenTransitionStyle = (
  style: unknown,
  name: unknown
): Record<string, unknown> | string | undefined => {
  const declarations = resolveLumenTransitionStyle(name)

  if (typeof style === 'string') {
    if (!declarations) return style

    const prefix = `view-transition-name: ${declarations['view-transition-name']}; view-transition-class: ${lumenSharedTransitionClass}`

    return style.trim() ? `${prefix}; ${style}` : prefix
  }

  const own = isStyleRecord(style) ? style : undefined

  if (!declarations) return own

  return { ...declarations, ...own }
}
