export interface BlogSection {
  /** Rendered HTML between this heading and the next one. */
  bodyHtml: string
  /** Inner HTML of the heading, which may hold inline code or emphasis. */
  headingHtml: string
  id: string
}

export interface BlogBody {
  /** Rendered HTML before the first section heading. */
  intro: string
  sections: BlogSection[]
}

const headingOpen = '<h2'
const headingClose = '</h2>'

const readId = (openTag: string): string => {
  const start = openTag.indexOf('id="')

  if (start < 0) throw new Error(`Blog section heading has no id: ${openTag}`)

  const end = openTag.indexOf('"', start + 4)

  if (end < 0) throw new Error(`Blog section heading has an unterminated id: ${openTag}`)

  return openTag.slice(start + 4, end)
}

/**
 * Split rendered Markdown at its second-level headings with one forward scan, so each section can be
 * rendered with a Lumen HeadingAnchor. Markup inside code is escaped by the renderer, so a literal
 * `<h2` in a code sample never starts a section.
 */
export const splitBlogSections = (html: string): BlogBody => {
  const sections: BlogSection[] = []
  let cursor = html.indexOf(headingOpen)
  const intro = cursor < 0 ? html : html.slice(0, cursor)

  while (cursor >= 0) {
    const openEnd = html.indexOf('>', cursor)
    const close = openEnd < 0 ? -1 : html.indexOf(headingClose, openEnd)

    if (openEnd < 0 || close < 0) throw new Error('Blog section heading is not closed.')

    const next = html.indexOf(headingOpen, close)

    sections.push({
      bodyHtml: html.slice(close + headingClose.length, next < 0 ? html.length : next),
      headingHtml: html.slice(openEnd + 1, close),
      id: readId(html.slice(cursor, openEnd + 1))
    })
    cursor = next
  }

  return { intro, sections }
}

export interface BlogCodeFence {
  code: string
  language: string
}

/** Fenced code blocks in document order, with their language and source, from one line scan. */
export const extractCodeFences = (markdown: string): BlogCodeFence[] => {
  const fences: BlogCodeFence[] = []
  let current: { language: string; lines: string[] } | undefined

  for (const line of markdown.split('\n')) {
    const trimmed = line.trimStart()

    if (!trimmed.startsWith('```')) {
      current?.lines.push(line)
      continue
    }

    if (current) {
      fences.push({ code: current.lines.join('\n'), language: current.language })
      current = undefined
    } else {
      current = { language: trimmed.slice(3).trim().split(/\s/u)[0] ?? '', lines: [] }
    }
  }

  return fences
}

export type BlogBlock =
  | { html: string; kind: 'html' }
  | { code: string; html: string; kind: 'code'; label: string; language: string }

const languageLabels: Readonly<Record<string, string>> = {
  astro: 'Astro',
  css: 'CSS',
  html: 'HTML',
  json: 'JSON',
  kotlin: 'Kotlin',
  shell: 'Shell',
  swift: 'Swift',
  ts: 'TypeScript',
  tsx: 'TSX'
}

export const getCodeLanguageLabel = (language: string): string =>
  languageLabels[language] ?? (language ? language.toUpperCase() : 'Code')

/**
 * Split rendered HTML into prose and highlighted `<pre>` blocks, pairing each block with its fence
 * in order so a Lumen Code frame can offer the original source for copying. A block without a
 * matching fence stays plain HTML rather than guessing its source.
 */
export const splitBlogBlocks = (
  html: string,
  fences: readonly BlogCodeFence[],
  cursor: { next: number }
): BlogBlock[] => {
  const blocks: BlogBlock[] = []
  let position = 0

  while (position < html.length) {
    const start = html.indexOf('<pre', position)

    if (start < 0) break

    const end = html.indexOf('</pre>', start)

    if (end < 0) break

    if (start > position) blocks.push({ html: html.slice(position, start), kind: 'html' })

    const preHtml = html.slice(start, end + '</pre>'.length)
    const fence = fences[cursor.next]

    cursor.next += 1
    blocks.push(
      fence
        ? {
            code: fence.code,
            html: preHtml,
            kind: 'code',
            label: getCodeLanguageLabel(fence.language),
            language: fence.language
          }
        : { html: preHtml, kind: 'html' }
    )
    position = end + '</pre>'.length
  }

  if (position < html.length) blocks.push({ html: html.slice(position), kind: 'html' })

  return blocks
}

/** Count the words a reader reads: prose only, without fenced code or Markdown syntax. */
export const countBlogWords = (markdown: string): number => {
  let words = 0
  let fenced = false

  for (const line of markdown.split('\n')) {
    if (line.trimStart().startsWith('```')) {
      fenced = !fenced
      continue
    }

    if (fenced) continue

    for (const token of line.split(/\s+/u)) if (/[\p{L}\p{N}]/u.test(token)) words += 1
  }

  return words
}
