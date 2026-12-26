import { useCallback, useEffect, useState } from 'react'

import { isLumenCommandGroupsValid, type LumenCommandItem } from './command-recipes.js'

export type SearchDialogProvider = (query: string, signal: AbortSignal) => Promise<readonly LumenCommandItem[]>

/** `idle` before the query is long enough, then `pending`, `error`, or the ranked matches. */
export type SearchDialogResultState = 'error' | 'idle' | 'pending' | readonly LumenCommandItem[]

/** One request: a new query, a new provider or a retry always starts the next generation. */
interface SearchDialogRequest {
  generation: number
  provider: SearchDialogProvider
  query: string | null
}

interface SearchDialogResponse {
  generation: number
  items: readonly LumenCommandItem[] | 'error'
}

/**
 * Loads matches for the current query. A new query, provider or retry aborts the previous request
 * and starts a new generation. Only an answer for the current generation is shown, so returning to
 * an earlier query (A, B, then A again) waits for its fresh answer instead of serving the old one.
 */
export const useSearchDialogResults = (
  query: string | null,
  provider: SearchDialogProvider
): { retry: () => void; state: SearchDialogResultState } => {
  const [request, setRequest] = useState<SearchDialogRequest>(() => ({ generation: 0, provider, query }))
  const [response, setResponse] = useState<SearchDialogResponse | null>(null)
  const stale = request.query !== query || request.provider !== provider

  // Adjusting state while rendering discards this render before it commits, so no frame shows a
  // previous query's matches.
  if (stale) setRequest(current => ({ generation: current.generation + 1, provider, query }))

  useEffect(() => {
    const { generation, provider: load, query: text } = request

    if (text === null) return

    const controller = new AbortController()
    const { signal } = controller

    const run = async (): Promise<void> => {
      try {
        const matches = await load(text, signal)

        if (signal.aborted) return

        const valid = isLumenCommandGroupsValid([{ id: 'results', label: '', items: matches }])

        setResponse({ generation, items: valid ? matches : 'error' })
      } catch {
        if (!signal.aborted) setResponse({ generation, items: 'error' })
      }
    }

    void run()

    return () => {
      controller.abort()
    }
  }, [request])

  const retry = useCallback(() => {
    setRequest(current => ({ ...current, generation: current.generation + 1 }))
  }, [])

  if (query === null) return { retry, state: 'idle' }

  const current = !stale && response?.generation === request.generation ? response.items : null

  return { retry, state: current ?? 'pending' }
}
