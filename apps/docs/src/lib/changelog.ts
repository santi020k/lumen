interface ChangelogListItem {
  html: string
  items: ChangelogListItem[]
}

type ChangelogBlock = { html: string; kind: 'paragraph' } | { items: ChangelogListItem[]; kind: 'list' }

interface ChangelogEntry {
  blocks: ChangelogBlock[]
}

interface ChangelogSection {
  entries: ChangelogEntry[]
  title: string
}

export interface ChangelogRelease {
  sections: ChangelogSection[]
  version: string
}

// The changelog is generated before the stable tag and package-family audit.
export const getChangelogHighlights = (
  releases: readonly ChangelogRelease[],
  candidate: { label: string; published: boolean; version: string },
  lumen62Published: boolean
) => {
  const pending = new Map<string, string>()
  if (!lumen62Published) pending.set('6.2.0', 'Preview')
  if (!candidate.published) pending.set(candidate.version, candidate.label)
  const latestRelease = releases.find(release => !pending.has(release.version))
  const latestReleaseHref = latestRelease ? `#v${latestRelease.version}` : '#release-highlights'
  const releaseLabel = (version: string) =>
    pending.get(version) ?? (version === latestRelease?.version ? 'Latest release' : 'Release')

  return { latestRelease, latestReleaseHref, releaseLabel }
}

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')

// A private-use character marks where a code span sits while bold text is resolved around it.
const codeMarker = ''

/**
 * Renders inline code spans and bold text. Bold may wrap a code span, asterisks inside code stay
 * literal, and an unpaired backtick or bold marker stays literal.
 */
const renderCode = (value: string): string => {
  const parts = value.replaceAll(codeMarker, '').split('`')

  if (parts.length % 2 === 0) {
    const unpaired = parts.pop() ?? ''

    parts[parts.length - 1] = `${parts.at(-1) ?? ''}\`${unpaired}`
  }

  const codeSpans: string[] = []

  const text = parts
    .map((part, index) => {
      if (index % 2 === 0) return part

      if (!part) return '``'

      codeSpans.push(part)

      return `${codeMarker}${codeSpans.length - 1}${codeMarker}`
    })
    .join('')

  return escapeHtml(text)
    .replaceAll(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replaceAll(/(\d+)/g, (_match, index: string) => `<code>${escapeHtml(codeSpans[Number(index)] ?? '')}</code>`)
}

export const renderChangelogInline = (value: string): string => {
  const linkPattern = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g
  let cursor = 0
  let html = ''

  for (const match of value.matchAll(linkPattern)) {
    const index = match.index

    html += renderCode(value.slice(cursor, index))

    html += `<a href="${escapeHtml(match[2] ?? '')}" rel="noopener noreferrer" target="_blank">${renderCode(match[1] ?? '')}</a>`

    cursor = index + match[0].length
  }

  return html + renderCode(value.slice(cursor))
}

interface DraftListItem {
  items: DraftListItem[]
  text: string[]
}

interface ListLevel {
  indent: number
  items: DraftListItem[]
}

const finishItems = (items: DraftListItem[]): ChangelogListItem[] =>
  items.map(item => ({ html: renderChangelogInline(item.text.join(' ')), items: finishItems(item.items) }))

/** Splits one entry into paragraphs and nested lists, using indentation for list depth. */
const parseEntryBlocks = (lines: string[]): ChangelogBlock[] => {
  const blocks: ({ html: string; kind: 'paragraph' } | { items: DraftListItem[]; kind: 'list' })[] = []
  let paragraph: string[] = []
  let levels: ListLevel[] = []
  let current: DraftListItem | undefined
  let afterBlank = false

  const flushParagraph = () => {
    if (paragraph.length === 0) return

    blocks.push({ html: renderChangelogInline(paragraph.join(' ')), kind: 'paragraph' })

    paragraph = []
  }

  for (const line of lines) {
    const text = line.trim()

    if (!text) {
      flushParagraph()

      afterBlank = true

      continue
    }

    const indent = line.length - line.trimStart().length

    if (text.startsWith('- ')) {
      flushParagraph()

      const item: DraftListItem = { items: [], text: [text.slice(2)] }

      while (levels.length > 0 && (levels.at(-1)?.indent ?? 0) > indent) levels.pop()

      const top = levels.at(-1)
      const parent = top?.items.at(-1)

      if (!top) {
        const list: DraftListItem[] = []

        blocks.push({ items: list, kind: 'list' })

        levels = [{ indent, items: list }]
      } else if (top.indent < indent && parent) {
        levels.push({ indent, items: parent.items })
      }

      levels.at(-1)?.items.push(item)

      current = item
    } else if (current && (!afterBlank || indent > (levels.at(-1)?.indent ?? 0))) {
      current.text.push(text)
    } else {
      levels = []
      current = undefined

      paragraph.push(text)
    }

    afterBlank = false
  }

  flushParagraph()

  return blocks.map(block =>
    block.kind === 'paragraph' ? block : { items: finishItems(block.items), kind: 'list' as const }
  )
}

const renderListItems = (items: ChangelogListItem[]): string =>
  `<ul>${items.map(item => `<li>${item.html}${item.items.length > 0 ? renderListItems(item.items) : ''}</li>`).join('')}</ul>`

/** Serializes a parsed entry to HTML. Every text fragment was escaped while parsing. */
export const renderChangelogEntry = (entry: ChangelogEntry): string =>
  entry.blocks
    .map(block => (block.kind === 'paragraph' ? `<p>${block.html}</p>` : renderListItems(block.items)))
    .join('')

export const parseChangelog = (source: string): ChangelogRelease[] => {
  const releases: ChangelogRelease[] = []
  let release: ChangelogRelease | undefined
  let section: ChangelogSection | undefined
  let entryLines: string[] = []

  const flushEntry = () => {
    if (!section || entryLines.length === 0) return

    const lines = entryLines

    entryLines = []

    if (lines.every(line => !line.trim()) || (lines[0] ?? '').trim().startsWith('Updated dependencies')) return

    section.entries.push({ blocks: parseEntryBlocks(lines) })
  }

  for (const line of source.split(/\r?\n/)) {
    const versionMatch = /^## (.+)$/.exec(line)
    const sectionMatch = /^### (.+)$/.exec(line)
    const entryMatch = /^- (.+)$/.exec(line)

    if (versionMatch) {
      flushEntry()

      release = { sections: [], version: versionMatch[0].slice(3) }

      releases.push(release)

      section = undefined

      continue
    }

    if (sectionMatch && release) {
      flushEntry()

      section = { entries: [], title: sectionMatch[0].slice(4) }

      release.sections.push(section)

      continue
    }

    if (entryMatch && section) {
      flushEntry()

      entryLines = [entryMatch[0].slice(2)]

      continue
    }

    if (entryLines.length > 0) entryLines.push(line)
  }

  flushEntry()

  return releases
    .map(item => ({
      ...item,
      sections: item.sections.filter(itemSection => itemSection.entries.length > 0)
    }))
    .filter(item => item.sections.length > 0)
}
