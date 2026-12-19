// Type-only: the move detail matches web Kanban without loading the core root entry.
import type { LumenKanbanMoveDetail, LumenKanbanMoveInput } from '@santi020k/lumen-core'
import type { TextStyle, ViewStyle } from 'react-native'

import type { LumenTheme } from './theme.js'

export type { LumenKanbanMoveDetail, LumenKanbanMoveInput } from '@santi020k/lumen-core'

export interface LumenKanbanCard {
  id: string
  label: string
  /** Localized supporting text shown below the card title. */
  meta?: string
  /** A short localized tag, such as a team or category, shown as a badge under the title. */
  tag?: string
  disabled?: boolean | undefined
}

export interface LumenKanbanColumnData {
  id: string
  label: string
  cards: readonly LumenKanbanCard[]
  capacity?: number | undefined
  disabled?: boolean | undefined
}

interface LumenKanbanMoveResult {
  columns: readonly LumenKanbanColumnData[]
  detail: LumenKanbanMoveDetail
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const optionalBoolean = (value: unknown): boolean => value === undefined || typeof value === 'boolean'

const validCard = (value: unknown): value is LumenKanbanCard => {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.label !== 'string') return false

  return (
    optionalBoolean(value.disabled) &&
    (value.meta === undefined || typeof value.meta === 'string') &&
    (value.tag === undefined || typeof value.tag === 'string')
  )
}

const validColumn = (value: unknown): value is LumenKanbanColumnData => {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.label !== 'string' ||
    !Array.isArray(value.cards)
  )
    return false

  if (!optionalBoolean(value.disabled) || (value.capacity !== undefined && typeof value.capacity !== 'number'))
    return false

  for (const card of value.cards as readonly unknown[]) if (!validCard(card)) return false

  return true
}

const validColumns = (value: unknown): value is readonly LumenKanbanColumnData[] => {
  if (!Array.isArray(value)) return false

  for (const column of value as readonly unknown[]) if (!validColumn(column)) return false

  return true
}

/** Insertion indices refer to the destination after removal of the moving card. */
export class LumenKanbanModel {
  readonly valid: boolean
  readonly columns: readonly LumenKanbanColumnData[]

  constructor(columns: readonly LumenKanbanColumnData[]) {
    this.columns = []

    if (!validColumns(columns)) {
      this.valid = false

      return
    }

    this.columns = columns

    const columnIds = new Set<string>()
    const cardIds = new Set<string>()

    this.valid = columns.every(column => {
      if (!column.id.trim() || columnIds.has(column.id)) return false

      columnIds.add(column.id)

      if (
        column.capacity !== undefined &&
        (!Number.isSafeInteger(column.capacity) || column.capacity < column.cards.length)
      )
        return false

      return column.cards.every((card: LumenKanbanCard) => {
        if (!card.id.trim() || cardIds.has(card.id)) return false

        cardIds.add(card.id)

        return true
      })
    })
  }

  private destination(
    cardId: string,
    toColumnId: string
  ): {
    source: LumenKanbanColumnData
    target: LumenKanbanColumnData
    card: LumenKanbanCard
  } | null {
    const source = this.columns.find(column => column.cards.some(card => card.id === cardId))
    const target = this.columns.find(column => column.id === toColumnId)
    const card = source?.cards.find(candidate => candidate.id === cardId)

    if (!source || !target || !card) return null

    if (source.disabled || target.disabled || card.disabled) return null

    return { source, target, card }
  }

  moving(cardId: string, toColumnId: string, toIndex: number): readonly LumenKanbanColumnData[] | null {
    return this.movingWithDetail(cardId, toColumnId, toIndex, 'keyboard')?.columns ?? null
  }

  /**
   * Moves a card and describes the move as web Kanban does: `beforeId` names the card it lands
   * before, and is left out when it lands last. `input` is `pointer` for a drag and `keyboard` for
   * the move buttons, the accessible path.
   */
  movingWithDetail(
    cardId: string,
    toColumnId: string,
    toIndex: number,
    input: LumenKanbanMoveInput
  ): LumenKanbanMoveResult | null {
    if (!this.valid || !Number.isSafeInteger(toIndex)) return null

    const destination = this.destination(cardId, toColumnId)

    if (!destination) return null

    const { source, target, card } = destination
    const targetCards = target.cards.filter(candidate => candidate.id !== cardId)
    const full = target.capacity !== undefined && targetCards.length >= target.capacity

    if (toIndex < 0 || toIndex > targetCards.length || full) return null

    if (source.id === target.id && source.cards.findIndex(candidate => candidate.id === cardId) === toIndex) return null

    const beforeId = targetCards[toIndex]?.id

    targetCards.splice(toIndex, 0, card)

    const columns = this.columns.map(column => {
      if (column.id === target.id) return { ...column, cards: targetCards }

      if (column.id === source.id) {
        return { ...column, cards: column.cards.filter(candidate => candidate.id !== cardId) }
      }

      return column
    })

    return {
      columns,
      detail: {
        ...(beforeId === undefined ? {} : { beforeId }),
        fromColumn: source.id,
        input,
        itemId: card.id,
        toColumn: target.id
      }
    }
  }
}

const fontWeight = (weight: number): TextStyle['fontWeight'] => String(weight) as TextStyle['fontWeight']

export interface LumenKanbanColumnChrome {
  column: ViewStyle
  empty: TextStyle
  heading: TextStyle
}

/**
 * Web `.ui-kanban__column`: a muted-surface column without a frame with the large radius, 12pt padding and
 * 8pt between cards, headed by a 13pt semibold ink title; empty columns read in 13pt muted copy.
 */
export const resolveLumenKanbanColumnChrome = (theme: LumenTheme): LumenKanbanColumnChrome => ({
  column: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.lg,
    gap: theme.spacing.sm,
    padding: theme.spacing.md
  },
  empty: { color: theme.colors.inkMuted, fontSize: 13, lineHeight: 18, paddingHorizontal: theme.spacing.xs },
  heading: {
    color: theme.colors.ink,
    flexShrink: 1,
    fontSize: 13,
    fontWeight: fontWeight(theme.fontWeights.semibold),
    lineHeight: 20
  }
})

export interface LumenKanbanCardChrome {
  meta: TextStyle
  /** Spacing inside the Lumen card that frames each item. */
  card: ViewStyle
  /** The row of quiet move controls under the card content. */
  controls: ViewStyle
  /** The drag handle beside the title, pulled into the card's top-end corner. */
  grip: ViewStyle
  /** The title row: card content beside the drag handle. */
  header: ViewStyle
  /** The tag badge under the title. */
  tag: ViewStyle
  title: TextStyle
}

// 44pt ghost controls center an 18pt icon: a 13pt bleed lines the icon up with the card's padding edge,
// and a 12pt vertical bleed centers it on the 20pt title line without growing the row.
const ghostIconBleed = 13
const titleLineHeight = 20
const ghostTitleBleed = (44 - titleLineHeight) / 2

/**
 * Web `.ui-kanban__column > .ui-card`: the default card (surface, card border, large radius and the
 * small token shadow) with 12×14 padding and 8pt gaps, a 14pt medium ink title on a 20pt line with the
 * drag handle at its end, and an optional tag badge below. The handle stays inside the card bounds.
 */
export const resolveLumenKanbanCardChrome = (theme: LumenTheme): LumenKanbanCardChrome => ({
  meta: { color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 },
  card: { gap: theme.spacing.sm, paddingHorizontal: 14, paddingVertical: theme.spacing.md },
  controls: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -ghostIconBleed },
  grip: { flexShrink: 0, marginEnd: -ghostIconBleed, marginVertical: -ghostTitleBleed },
  header: { alignItems: 'flex-start', flexDirection: 'row', gap: theme.spacing.sm },
  tag: { alignSelf: 'flex-start' },
  title: {
    color: theme.colors.ink,
    fontSize: theme.fontSizes.sm,
    fontWeight: fontWeight(theme.fontWeights.medium),
    lineHeight: titleLineHeight
  }
})
