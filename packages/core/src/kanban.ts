import { type LumenLocale, resolveLumenLocale } from './locale.js'
import { formatLumenMessageTemplate, resolveLumenMessageOverrides } from './message-template.js'

export type LumenKanbanMoveInput = 'keyboard' | 'pointer'

export type LumenKanbanMoveStatus = 'requested' | 'completed' | 'failed'

/** Message templates support {column} and {item}; labels are rendered as text, never HTML. */
export interface LumenKanbanLabels {
  requested: string
  completed: string
  failed: string
}

// cspell:words Movimiento solicitado Movido pudo mover Déplacement demandé vers Déplacé Impossible déplacer Movimento solicitado Movido Não foi possível mover
// cspell:words طُلب النقل إلى اكتمل تعذّر
const kanbanMessages: Readonly<Record<LumenLocale, LumenKanbanLabels>> = {
  en: {
    requested: 'Move requested to {column}.',
    completed: 'Moved to {column}.',
    failed: 'Could not move to {column}.'
  },
  es: {
    requested: 'Movimiento solicitado a {column}.',
    completed: 'Movido a {column}.',
    failed: 'No se pudo mover a {column}.'
  },
  fr: {
    requested: 'Déplacement demandé vers {column}.',
    completed: 'Déplacé vers {column}.',
    failed: 'Impossible de déplacer vers {column}.'
  },
  pt: {
    requested: 'Movimento solicitado para {column}.',
    completed: 'Movido para {column}.',
    failed: 'Não foi possível mover para {column}.'
  },
  ar: {
    requested: 'طُلب النقل إلى {column}.',
    completed: 'اكتمل النقل إلى {column}.',
    failed: 'تعذّر النقل إلى {column}.'
  }
}

export const resolveLumenKanbanLabels = (
  locale?: string,
  overrides?: Partial<LumenKanbanLabels>
): LumenKanbanLabels => {
  const language = new Intl.Locale(resolveLumenLocale(locale)).language
  const selected = language === 'es' || language === 'fr' || language === 'pt' || language === 'ar' ? language : 'en'

  return resolveLumenMessageOverrides({ ...kanbanMessages[selected] }, overrides)
}

export const formatLumenKanbanMessage = (
  labels: LumenKanbanLabels,
  status: LumenKanbanMoveStatus,
  column: string,
  item: string
): string => formatLumenMessageTemplate(labels[status], { column, item })

export interface LumenKanbanMoveDetail {
  beforeId?: string
  fromColumn: string
  input: LumenKanbanMoveInput
  itemId: string
  toColumn: string
}

/** Explicit application-owned outcome; neither accepting a request nor resolving a callback reports success. */
export interface LumenKanbanMoveResultDetail extends LumenKanbanMoveDetail {
  status: Exclude<LumenKanbanMoveStatus, 'requested'>
  columnLabel?: string
  itemLabel?: string
}

export const createLumenKanbanMoveResultDetail = (value: unknown): LumenKanbanMoveResultDetail | null => {
  if (typeof value !== 'object' || value === null) return null

  if (
    !('status' in value) ||
    (value.status !== 'completed' && value.status !== 'failed') ||
    !('input' in value) ||
    (value.input !== 'keyboard' && value.input !== 'pointer') ||
    !('itemId' in value) ||
    typeof value.itemId !== 'string' ||
    !('fromColumn' in value) ||
    typeof value.fromColumn !== 'string' ||
    !('toColumn' in value) ||
    typeof value.toColumn !== 'string'
  )
    return null

  const detail = createLumenKanbanMoveDetail({
    itemId: value.itemId,
    fromColumn: value.fromColumn,
    toColumn: value.toColumn,
    input: value.input,
    ...('beforeId' in value && typeof value.beforeId === 'string' ? { beforeId: value.beforeId } : {})
  })

  if (!detail) return null

  return {
    ...detail,
    status: value.status,
    ...('columnLabel' in value && typeof value.columnLabel === 'string' ? { columnLabel: value.columnLabel } : {}),
    ...('itemLabel' in value && typeof value.itemLabel === 'string' ? { itemLabel: value.itemLabel } : {})
  }
}

export const createLumenKanbanMoveDetail = ({
  beforeId,
  fromColumn,
  input,
  itemId,
  toColumn
}: LumenKanbanMoveDetail): LumenKanbanMoveDetail | null => {
  const normalizedItemId = itemId.trim()
  const normalizedFromColumn = fromColumn.trim()
  const normalizedToColumn = toColumn.trim()
  const normalizedBeforeId = beforeId?.trim()

  if (!normalizedItemId || !normalizedFromColumn || !normalizedToColumn) return null

  return {
    ...(normalizedBeforeId ? { beforeId: normalizedBeforeId } : {}),
    fromColumn: normalizedFromColumn,
    input,
    itemId: normalizedItemId,
    toColumn: normalizedToColumn
  }
}

export const getAdjacentKanbanColumn = (
  columns: readonly string[],
  currentColumn: string,
  direction: -1 | 1,
  rightToLeft = false
): string | undefined => {
  const currentIndex = columns.indexOf(currentColumn)

  if (currentIndex < 0) return undefined

  const effectiveDirection = rightToLeft ? -direction : direction
  const nextIndex = currentIndex + effectiveDirection

  return columns[nextIndex]
}
