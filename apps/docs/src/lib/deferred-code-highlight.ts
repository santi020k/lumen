import type { renderCodeTokens } from './code-highlight-tokens'

/**
 * `CodeTabs` with `highlightInactive={false}` renders initially hidden panels as plain text marked
 * `data-code-plain`. This watcher highlights such a panel when it opens, loading the tokenizer only
 * then, so a page with several framework tabs downloads and builds syntax nodes on demand.
 */
type RenderCodeTokens = typeof renderCodeTokens

export type LoadCodeRenderer = () => Promise<RenderCodeTokens>

const plainSelector = 'code[data-code-plain]'

const loadCodeRenderer: LoadCodeRenderer = async () => (await import('./code-highlight-tokens')).renderCodeTokens

/**
 * Highlights each plain code panel when it opens, whether a click, the keyboard, a stored
 * preference or a synchronized tab group opened it. Plain text stays when loading fails or the
 * code changed meanwhile. Returns a function that stops watching and drops pending updates.
 */
export const watchCodeHighlights = (root: ParentNode, load: LoadCodeRenderer = loadCodeRenderer): (() => void) => {
  let active = true
  const waiting = new Map<HTMLElement, HTMLElement[]>()

  const highlight = async (code: HTMLElement): Promise<void> => {
    const source = code.textContent ?? ''
    const language = code.closest<HTMLElement>('[data-ui-code]')?.dataset.language ?? ''
    const render = await load().catch(() => undefined)

    if (!render || !active || !code.isConnected || !code.hasAttribute('data-code-plain')) return

    if (code.textContent !== source) return

    let highlighted: DocumentFragment

    try {
      highlighted = render(code.ownerDocument, source, language)
    } catch {
      return
    }

    if (highlighted.textContent !== source) return

    code.replaceChildren(highlighted)
    code.removeAttribute('data-code-plain')
  }

  const revealOpenPanel = (panel: HTMLElement): void => {
    if (panel.hidden) return

    for (const code of waiting.get(panel) ?? []) void highlight(code)

    waiting.delete(panel)
  }

  for (const code of root.querySelectorAll<HTMLElement>(plainSelector)) {
    const panel = code.closest<HTMLElement>('[role="tabpanel"]')

    if (panel) waiting.set(panel, [...(waiting.get(panel) ?? []), code])
    else void highlight(code)
  }

  for (const panel of [...waiting.keys()]) revealOpenPanel(panel)

  if (!waiting.size) {
    return () => {
      active = false
    }
  }

  const observer = new MutationObserver(records => {
    for (const { target } of records) {
      if (target instanceof HTMLElement && waiting.has(target)) revealOpenPanel(target)
    }

    if (!waiting.size) observer.disconnect()
  })

  for (const panel of waiting.keys()) observer.observe(panel, { attributeFilter: ['hidden'], attributes: true })

  return () => {
    active = false
    observer.disconnect()
    waiting.clear()
  }
}
