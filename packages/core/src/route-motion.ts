/**
 * Route motion: which way a page change moves, so a site reads as one connected map. Section
 * roots sit side by side in navigation order, so choosing one pans the way the navigation reads,
 * and numbered archive pages pan through their pages. Opening a page from another rises over it;
 * returning to an enclosing page or a section settles back. A history step back replays the move
 * that led forward, in reverse. The same page under another prefix, such as a locale, only fades.
 */
export type LumenRouteMotion = 'deeper' | 'fade' | 'next' | 'prev' | 'up'

export const lumenRouteMotions = ['next', 'prev', 'deeper', 'up', 'fade'] as const satisfies readonly LumenRouteMotion[]

export interface LumenRouteMove {
  /** The current section changes along the navigation, so a section marker can travel. */
  glide: boolean
  motion: LumenRouteMotion
}

export interface LumenRouteMoveInput {
  /**
   * Treats a numeric final segment as a page of the same archive (/blog/, /blog/2/), so moving
   * between pages pans instead of rising. Off by default, because ids such as /orders/1042/ look
   * the same.
   */
  archivePages?: boolean | undefined
  /** `back` for a history step back; anything else moves forward. */
  direction?: string | undefined
  from: string | URL
  /**
   * Maps a pathname to its canonical form before comparison, for example stripping a locale
   * prefix. Defaults to the pathname itself.
   */
  normalizePath?: ((pathname: string) => string) | undefined
  /** Section root paths in navigation order, usually starting with the home page. */
  sections?: readonly string[] | undefined
  to: string | URL
}

const reversed: Record<LumenRouteMotion, LumenRouteMotion> = {
  deeper: 'up',
  fade: 'fade',
  next: 'prev',
  prev: 'next',
  up: 'deeper'
}

const pathnameOf = (value: string | URL): string => {
  if (typeof value !== 'string') return value.pathname

  try {
    return new URL(value, 'https://lumen.invalid').pathname
  } catch {
    return '/'
  }
}

const withTrailingSlash = (path: string): string => (path.endsWith('/') ? path : `${path}/`)

const isDigits = (value: string): boolean => {
  if (value === '') return false

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)

    if (code < 48 || code > 57) return false
  }

  return true
}

/** Archives number their later pages in a final segment: /blog/, /blog/2/, /blog/3/. */
const archivePage = (path: string): { base: string; page: number } => {
  // Paths end in a slash; the final segment runs from the slash before it.
  const start = path.lastIndexOf('/', path.length - 2) + 1
  const last = path.slice(start, -1)

  return isDigits(last) ? { base: path.slice(0, start), page: Number(last) } : { base: path, page: 1 }
}

/** A page belongs to its own section root or the deepest root enclosing it; home encloses only itself. */
const sectionOf = (path: string, sections: readonly string[]): number | undefined => {
  let section: number | undefined
  let matched = 0

  sections.forEach((root, index) => {
    const encloses = root === '/' ? path === '/' : path.startsWith(root)

    if (encloses && root.length > matched) {
      section = index

      matched = root.length
    }
  })

  return section
}

/** Choosing a section root from anywhere in another section pans toward it. */
const sectionPan = (source: string, target: string, sections: readonly string[]): LumenRouteMove | undefined => {
  const sourceSection = sectionOf(source, sections)
  const targetSection = sectionOf(target, sections)

  if (sourceSection === undefined || targetSection === undefined || sourceSection === targetSection) return undefined

  if (sections[targetSection] !== target) return undefined

  return { glide: true, motion: targetSection > sourceSection ? 'next' : 'prev' }
}

/** Numbered pages of one archive pan through it without moving the section marker. */
const archivePan = (source: string, target: string): LumenRouteMove | undefined => {
  const sourcePage = archivePage(source)
  const targetPage = archivePage(target)

  if (sourcePage.base !== targetPage.base) return undefined

  return { glide: false, motion: targetPage.page > sourcePage.page ? 'next' : 'prev' }
}

const forwardMove = (
  source: string,
  target: string,
  sections: readonly string[],
  archives: boolean
): LumenRouteMove => {
  if (source === target) return { glide: false, motion: 'fade' }

  const pan = sectionPan(source, target, sections) ?? (archives ? archivePan(source, target) : undefined)

  if (pan) return pan

  if (source !== '/' && target.startsWith(source)) return { glide: false, motion: 'deeper' }

  if (source.startsWith(target) || sections.includes(target)) return { glide: false, motion: 'up' }

  return { glide: false, motion: 'deeper' }
}

const withLeadingSlash = (path: string): string => (path.startsWith('/') ? path : `/${path}`)

/** Resolves the route motion for a navigation; pure, so routers and tests can share it. */
export const resolveLumenRouteMove = (input: LumenRouteMoveInput): LumenRouteMove => {
  const { archivePages = false, direction, from, normalizePath, sections = [], to } = input

  const normalize = (pathname: string): string => {
    const canonical = normalizePath ? normalizePath(pathname) : pathname

    return withTrailingSlash(withLeadingSlash(canonical))
  }

  const roots = sections.map(section => normalize(pathnameOf(section)))
  const source = normalize(pathnameOf(from))
  const target = normalize(pathnameOf(to))

  if (direction !== 'back') return forwardMove(source, target, roots, archivePages)

  const { glide, motion } = forwardMove(target, source, roots, archivePages)

  return { glide, motion: reversed[motion] }
}

export const normalizeLumenRouteMotion = (value: unknown): LumenRouteMotion | undefined =>
  lumenRouteMotions.find(motion => motion === value)
