import {
  createLumenKanbanMoveDetail,
  createLumenKanbanMoveResultDetail,
  formatLumenKanbanMessage,
  type LumenKanbanLabels,
  type LumenKanbanMoveDetail,
  type LumenKanbanMoveResultDetail,
  type LumenKanbanMoveStatus,
  resolveLumenKanbanLabels
} from './kanban.js'

const boardSelector = '[data-ui-kanban], lumen-kanban-board'

export interface LumenKanbanFeedbackOptions {
  locale?: string
  labels?: Partial<LumenKanbanLabels>
}

/** Resolves labels from the supplied move, never from the most recently requested move. */
export const getLumenKanbanAnnouncement = (
  root: HTMLElement | null,
  detail: LumenKanbanMoveDetail & { columnLabel?: string; itemLabel?: string },
  status: LumenKanbanMoveStatus,
  options: LumenKanbanFeedbackOptions = {}
): string => {
  const owns = (element: HTMLElement): boolean => element.closest(boardSelector) === root
  const column = Array.from(
    root?.querySelectorAll<HTMLElement>('[data-ui-kanban-column], lumen-kanban-column') ?? []
  ).find(
    element => owns(element) && (element.dataset.uiKanbanColumn ?? element.getAttribute('value')) === detail.toColumn
  )
  const item = Array.from(root?.querySelectorAll<HTMLElement>('[data-ui-kanban-item]') ?? []).find(
    element => owns(element) && (element.dataset.uiKanbanItem || element.id) === detail.itemId
  )
  const ownedInColumn = (selector: string): HTMLElement | undefined =>
    Array.from(column?.querySelectorAll<HTMLElement>(selector) ?? []).find(owns)
  // An explicit label wins over the heading around it, so a count badge beside the column name stays
  // out of the announcement.
  const columnName = ownedInColumn('[data-ui-kanban-column-label]') ?? ownedInColumn('h2, h3')
  const columnLabel =
    detail.columnLabel || column?.getAttribute('aria-label') || columnName?.textContent?.trim() || detail.toColumn
  const itemLabel =
    detail.itemLabel || item?.getAttribute('aria-label') || item?.dataset.uiKanbanItemLabel || detail.itemId
  const labels: Partial<LumenKanbanLabels> = { ...options.labels }

  for (const key of ['requested', 'completed', 'failed'] as const) {
    const value = root?.getAttribute(`data-ui-kanban-${key}-message`) ?? root?.getAttribute(`${key}-message`)

    if (value && labels[key] === undefined) labels[key] = value
  }

  const locale = options.locale ?? root?.closest<HTMLElement>('[lang]')?.lang

  return formatLumenKanbanMessage(resolveLumenKanbanLabels(locale, labels), status, columnLabel, itemLabel)
}

/** Dispatch on the board after the application determines an outcome. This never moves or saves data. */
export const reportLumenKanbanMoveResult = (root: HTMLElement, result: LumenKanbanMoveResultDetail): boolean => {
  const detail = createLumenKanbanMoveResultDetail(result)

  if (!detail || !root.isConnected) return false

  return root.dispatchEvent(new CustomEvent('ui:kanban-move-result', { bubbles: true, detail }))
}

export interface LumenKanbanFeedbackController {
  requestMove: (detail: LumenKanbanMoveDetail) => boolean
  destroy: () => void
}

/** Shared Astro/Elements feedback lifecycle. Completion and failure require an explicit host event. */
export const createLumenKanbanFeedbackController = (root: HTMLElement): LumenKanbanFeedbackController => {
  const abort = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  let generated: HTMLElement | undefined
  let revision = 0
  let destroyed = false

  const region = (): HTMLElement => {
    const existing = Array.from(root.querySelectorAll<HTMLElement>('[data-ui-kanban-live]')).find(
      element => element.closest(boardSelector) === root
    )
    const live = existing ?? root.ownerDocument.createElement('span')

    live.classList.add('ui-visually-hidden')
    live.dataset.uiKanbanLive = ''
    live.setAttribute('role', 'status')
    live.setAttribute('aria-live', 'polite')
    live.setAttribute('aria-atomic', 'true')

    if (!existing) {
      generated = live
      root.append(live)
    }

    return live
  }

  const announce = (
    detail: LumenKanbanMoveDetail & { columnLabel?: string; itemLabel?: string },
    status: LumenKanbanMoveStatus
  ): void => {
    revision += 1
    clearTimeout(timer)
    const live = region()
    const text = getLumenKanbanAnnouncement(root, detail, status)

    live.textContent = ''
    timer = setTimeout(() => {
      timer = undefined

      if (!destroyed && root.isConnected) live.textContent = text
    }, 30)
  }

  region()
  root.addEventListener(
    'ui:kanban-move-result',
    event => {
      if (event.target !== root || !(event instanceof CustomEvent)) return

      const value: unknown = event.detail
      const detail = createLumenKanbanMoveResultDetail(value)

      if (detail) announce(detail, detail.status)
    },
    { signal: abort.signal }
  )

  return {
    requestMove: input => {
      const detail = createLumenKanbanMoveDetail(input)

      if (destroyed || !detail) return false

      const before = revision
      const accepted = root.dispatchEvent(
        new CustomEvent('ui:kanban-move-request', {
          bubbles: true,
          cancelable: true,
          detail
        })
      )

      // A synchronous host result must not be replaced by the weaker request announcement.
      if (accepted && before === revision) announce(detail, 'requested')

      return accepted
    },
    destroy: () => {
      destroyed = true
      clearTimeout(timer)
      abort.abort()
      generated?.remove()
    }
  }
}
