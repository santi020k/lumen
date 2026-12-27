import { type LumenSearchProvider, type LumenSearchResult, resolveLumenSearchResultHref } from './search-dialog.js'

export interface LumenStaticSearchOptions {
  /** Resolve the index and result links against this URL. Defaults to the document base URL. */
  base?: string
  /** Maximum unique results per query. Defaults to eight. */
  limit?: number
}

interface SearchEntry {
  result: LumenSearchResult
  title: string
  body: string
}

const fold = (text: string): string =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replaceAll(/[\u0300-\u036f]/gu, '')
    .replaceAll(/\s+/gu, ' ')
    .trim()

const keywords = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (!Array.isArray(value)) return ''

  const words: unknown[] = value

  return words.filter(word => typeof word === 'string').join(' ')
}

const parseIndex = (body: unknown, base: string): SearchEntry[] => {
  if (!Array.isArray(body)) throw new TypeError('Expected a JSON array of search results.')

  const rows: unknown[] = body
  const entries: SearchEntry[] = []

  for (const row of rows) {
    if (typeof row !== 'object' || !row || !('title' in row) || typeof row.title !== 'string') continue

    const title = row.title.trim()
    const href = 'href' in row ? resolveLumenSearchResultHref(row.href, base) : undefined

    if (!title || !href) continue

    const description = 'description' in row && typeof row.description === 'string' ? row.description.trim() : ''
    const text = 'text' in row && typeof row.text === 'string' ? row.text : ''
    const tags = 'keywords' in row ? keywords(row.keywords) : ''

    entries.push({
      body: fold(`${description} ${tags} ${text}`),
      result: description ? { description, href, title } : { href, title },
      title: fold(title)
    })
  }

  if (rows.length && !entries.length) throw new TypeError('The search index has no valid results.')

  return entries
}

// Exact, prefix and other title matches precede matches that need the body. Keep index order for ties.
const rank = (entry: SearchEntry, phrase: string, terms: readonly string[]): number => {
  if (entry.title === phrase) return 5
  if (entry.title.startsWith(phrase)) return 4
  if (entry.title.includes(phrase)) return 3

  let titleOnly = true

  for (const term of terms) {
    if (entry.title.includes(term)) continue
    if (!entry.body.includes(term)) return 0
    titleOnly = false
  }

  return titleOnly ? 2 : 1
}

const searchIndex = (entries: SearchEntry[], phrase: string, limit: number): LumenSearchResult[] => {
  const terms = [...new Set(phrase.split(' '))]
  const matches = entries
    .map(entry => ({ result: entry.result, score: rank(entry, phrase, terms) }))
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score)
  const unique = new Map<string, LumenSearchResult>()

  for (const { result } of matches) {
    if (!unique.has(result.href)) unique.set(result.href, { ...result })
    if (unique.size === limit) break
  }

  return [...unique.values()]
}

// A query can stop waiting without cancelling the download for other queries.
const untilAborted = <T>(promise: Promise<T>, signal: AbortSignal): Promise<T> => {
  let onAbort: () => void

  return new Promise<T>((resolve, reject) => {
    onAbort = () => {
      reject(signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError'))
    }

    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(resolve).catch(reject)
  }).finally(() => {
    signal.removeEventListener('abort', onAbort)
  })
}

/**
 * Lazily fetch a static JSON array of { title, href, description?, keywords?, text? } records.
 * Concurrent queries share one download. Cancelling a query does not cancel that download.
 * A successful index stays with this provider. A failed load is retried by the next query.
 */
export const createLumenStaticSearchProvider = (
  source: string,
  { base, limit = 8 }: LumenStaticSearchOptions = {}
): LumenSearchProvider => {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Search limit must be a positive integer.')

  let loading: Promise<SearchEntry[]> | undefined

  const load = async (): Promise<SearchEntry[]> => {
    const origin = base ?? (typeof document === 'undefined' ? source : document.baseURI)
    const url = resolveLumenSearchResultHref(source, origin)

    if (!url) throw new TypeError('Expected an HTTP or HTTPS search index URL.')

    const response = await fetch(url)

    if (!response.ok) throw new Error(`The search index returned ${response.status}.`)

    const body: unknown = await response.json()

    return parseIndex(body, origin)
  }

  return async (query, signal) => {
    signal.throwIfAborted()

    const phrase = fold(query)

    if (!phrase) return []

    loading ??= load().catch((error: unknown) => {
      loading = undefined

      throw error
    })

    const entries = await untilAborted(loading, signal)

    signal.throwIfAborted()

    return searchIndex(entries, phrase, limit)
  }
}
