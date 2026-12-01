/** `line` renders words and groups them by measured line once the element is laid out. */
export type LumenSplitTextBy = 'char' | 'line' | 'word'

export type LumenSplitTextTrigger = 'load' | 'none' | 'visible'

/** One masked, independently animated piece of text. */
export interface LumenSplitTextItem {
  index: number
  value: string
}

/**
 * A word keeps its characters together on one line; whitespace between words stays
 * outside every mask so wrapping, justification and copied text are unaffected.
 */
export type LumenSplitTextPart =
  | { kind: 'space'; value: string }
  | { items: LumenSplitTextItem[]; kind: 'word'; value: string }

export interface LumenSplitTextOptions {
  by?: LumenSplitTextBy | undefined
  /** Starting stagger index, so several runs inside one heading continue one sequence. */
  offset?: number | undefined
}

export interface LumenSplitTextResult {
  /** Number of masked items; add it to `offset` to continue the stagger in a following run. */
  count: number
  parts: LumenSplitTextPart[]
}

export const normalizeLumenSplitTextBy = (value: unknown): LumenSplitTextBy =>
  value === 'char' || value === 'line' ? value : 'word'

export const normalizeLumenSplitTextTrigger = (value: unknown): LumenSplitTextTrigger =>
  value === 'load' || value === 'none' ? value : 'visible'

/** Clamp an uncontrolled numeric option to a finite, non-negative integer. */
export const normalizeLumenSplitTextCount = (value: unknown, fallback = 0): number => {
  const number = typeof value === 'number' ? value : Number(value)

  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback
}

/** A maximum delay in milliseconds for the last item, or undefined when none is set. */
export const normalizeLumenSplitTextMaxDelay = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === '') return undefined

  const number = typeof value === 'number' ? value : Number(value)

  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : undefined
}

export interface LumenSplitTextStyleOptions {
  /** Number of items in this run. */
  count: number
  maxDelay?: unknown
  offset?: unknown
  stagger?: unknown
}

/**
 * Custom properties every adapter writes on the root. CSS derives the per-item step as
 * min(stagger, maxDelay / last), so a long run never waits longer than `maxDelay` for its last
 * item; `--ui-split-last` is the last stagger index, which line grouping updates after layout.
 */
export const lumenSplitTextStyleProperties = (
  options: LumenSplitTextStyleOptions
): Record<`--ui-split-${string}`, string> => {
  const offset = normalizeLumenSplitTextCount(options.offset)
  const maxDelay = normalizeLumenSplitTextMaxDelay(options.maxDelay)
  const count = Number.isFinite(options.count) ? Math.max(0, Math.floor(options.count)) : 0
  const last = Math.max(1, offset + count - 1)

  return {
    '--ui-split-stagger': `${normalizeLumenSplitTextCount(options.stagger, 40)}ms`,
    '--ui-split-last': String(last),
    ...(maxDelay === undefined ? {} : { '--ui-split-max-delay': `${maxDelay}ms` })
  }
}

/** Breaking whitespace only; no-break spaces stay inside words to keep their no-wrap meaning. */
const breakingSpaces = new Set([0x20, 0x1680, 0x2028, 0x2029, 0x205f, 0x3000])

const isBreakingSpace = (code: number): boolean =>
  breakingSpaces.has(code) || (code >= 0x09 && code <= 0x0d) || (code >= 0x2000 && code <= 0x200a && code !== 0x2007)

const combiningMark = /^\p{M}$/u
const isRegionalIndicator = (code: number): boolean => code >= 0x1f1e6 && code <= 0x1f1ff

/** Code points that extend the previous grapheme in the fallback segmenter. */
const extendsCluster = (character: string, code: number): boolean =>
  code === 0x200d ||
  (code >= 0xfe00 && code <= 0xfe0f) ||
  (code >= 0x1f3fb && code <= 0x1f3ff) ||
  (code >= 0xe0020 && code <= 0xe007f) ||
  (code >= 0xe0100 && code <= 0xe01ef) ||
  combiningMark.test(character)

/** Linear fallback for runtimes without Intl.Segmenter; keeps common emoji and marks intact. */
const fallbackGraphemes = (value: string): string[] => {
  const clusters: string[] = []
  let current = ''
  let joinNext = false
  let pendingRegional = false

  for (const character of value) {
    const code = character.codePointAt(0) ?? 0
    const regional = isRegionalIndicator(code)

    if (current !== '' && (joinNext || extendsCluster(character, code) || (regional && pendingRegional))) {
      current += character

      pendingRegional = false
    } else {
      if (current !== '') clusters.push(current)

      current = character

      pendingRegional = regional
    }

    joinNext = code === 0x200d
  }

  if (current !== '') clusters.push(current)

  return clusters
}

const createGraphemeSplitter = (): ((value: string) => string[]) => {
  // Older engines (and some embedded runtimes) do not implement Intl.Segmenter.
  if (typeof Reflect.get(Intl, 'Segmenter') !== 'function') return fallbackGraphemes

  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

  return value => Array.from(segmenter.segment(value), entry => entry.segment)
}

/** Accept strings and primitive numbers; anything else renders no text rather than "[object Object]". */
const toLumenSplitTextValue = (text: unknown): string => {
  if (typeof text === 'string') return text

  return typeof text === 'number' || typeof text === 'bigint' ? text.toString() : ''
}

/**
 * Split uncontrolled text into words and whitespace with one linear scan. Character
 * splitting uses grapheme clusters so emoji, flags and combining marks are never broken.
 */
export const splitLumenText = (text: unknown, options: LumenSplitTextOptions = {}): LumenSplitTextResult => {
  const value = toLumenSplitTextValue(text)
  const by = normalizeLumenSplitTextBy(options.by)
  const offset = normalizeLumenSplitTextCount(options.offset)
  const graphemes = by === 'char' ? createGraphemeSplitter() : undefined
  const parts: LumenSplitTextPart[] = []
  let count = 0
  let start = 0

  const push = (end: number, space: boolean): void => {
    if (end <= start) return

    const run = value.slice(start, end)

    if (space) {
      parts.push({ kind: 'space', value: run })
    } else {
      const pieces = graphemes ? graphemes(run) : [run]

      parts.push({
        items: pieces.map(piece => ({ index: offset + count++, value: piece })),
        kind: 'word',
        value: run
      })
    }

    start = end
  }

  for (let index = 0; index < value.length; index += 1) {
    const space = isBreakingSpace(value.charCodeAt(index))
    const previousSpace = index > 0 && isBreakingSpace(value.charCodeAt(index - 1))

    if (index > 0 && space !== previousSpace) push(index, previousSpace)
  }

  push(value.length, value.length > 0 && isBreakingSpace(value.charCodeAt(value.length - 1)))

  return { count, parts }
}

/** The line of each word: a word starts a new line when its top moves by more than half its height. */
const measureLumenSplitTextLines = (words: readonly HTMLElement[]): number[] => {
  const boxes = words.map(word => word.getBoundingClientRect())
  const lines: number[] = []
  let line = 0
  let lineTop: number | undefined

  for (const box of boxes) {
    if (lineTop === undefined) lineTop = box.top
    else if (Math.abs(box.top - lineTop) > Math.max(1, box.height / 2)) {
      line += 1

      lineTop = box.top
    }

    lines.push(line)
  }

  return lines
}

/** A root inside display: none has no layout; browsers without checkVisibility always group. */
const hasLumenSplitTextLayout = (root: HTMLElement): boolean =>
  typeof root.checkVisibility !== 'function' || root.checkVisibility()

/** Inline roots never report resizes, so observe the layout boxes that wrap them as well. */
const observeLumenSplitTextLayout = (root: HTMLElement, onResize: () => void): ResizeObserver | undefined => {
  const view = root.ownerDocument.defaultView

  if (!view || typeof view.ResizeObserver !== 'function') return undefined

  const observer = new view.ResizeObserver(onResize)

  for (let target: HTMLElement | null = root; target; target = target.parentElement) observer.observe(target)

  return observer
}

/**
 * Line mode: give every word on one rendered line the same stagger index, starting from the
 * first item's index (the run's offset), and keep `--ui-split-last` in step so a `maxDelay`
 * counts lines. Reads every word position first, then writes, and regroups after resizes and
 * font loads. Returns a cleanup. Without this binding the words keep their word indices.
 */
export const bindLumenSplitTextLines = (root: HTMLElement): (() => void) => {
  const view = root.ownerDocument.defaultView
  const first = root.querySelector<HTMLElement>('.ui-split-text__item')
  const offset = first ? normalizeLumenSplitTextCount(first.style.getPropertyValue('--ui-split-index')) : 0
  let frame: number | undefined
  let active = true

  const group = (): void => {
    frame = undefined

    if (!active || !hasLumenSplitTextLayout(root)) return

    const words = [...root.querySelectorAll<HTMLElement>('.ui-split-text__word')]
    const lines = measureLumenSplitTextLines(words)

    for (const [position, word] of words.entries()) {
      const index = String(offset + (lines[position] ?? 0))

      for (const item of word.querySelectorAll<HTMLElement>('.ui-split-text__item'))
        item.style.setProperty('--ui-split-index', index)
    }

    root.style.setProperty('--ui-split-last', String(Math.max(1, offset + (lines.at(-1) ?? 0))))
  }

  const schedule = (): void => {
    if (!active || frame !== undefined) return

    if (view) frame = view.requestAnimationFrame(group)
    else group()
  }

  group()

  const observer = observeLumenSplitTextLayout(root, schedule)

  // jsdom and some embedded runtimes have no FontFaceSet.
  if ('fonts' in root.ownerDocument) root.ownerDocument.fonts.ready.then(schedule).catch(reportError)

  return () => {
    active = false

    observer?.disconnect()

    if (frame !== undefined) view?.cancelAnimationFrame(frame)
  }
}
