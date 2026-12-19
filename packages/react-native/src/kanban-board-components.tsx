import { type ComponentRef, type ReactElement, type ReactNode, useRef, useState } from 'react'
import { I18nManager, PanResponder, ScrollView, type TextStyle, View, type ViewProps } from 'react-native'

import { LumenCountPill } from './count-pill.js'
import { LumenGhostIconButton } from './ghost-icon-button.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import {
  type LumenKanbanCard,
  type LumenKanbanColumnData,
  LumenKanbanModel,
  type LumenKanbanMoveDetail,
  resolveLumenKanbanCardChrome,
  resolveLumenKanbanColumnChrome
} from './kanban-recipes.js'
import { LumenBadge, LumenText } from './primitives.js'
import { LumenCard } from './shared-components.js'
import { LumenArrowDownIconGraphic } from './static-icons/arrow-down.generated.js'
import { LumenArrowLeftIconGraphic } from './static-icons/arrow-left.generated.js'
import { LumenArrowRightIconGraphic } from './static-icons/arrow-right.generated.js'
import { LumenArrowUpIconGraphic } from './static-icons/arrow-up.generated.js'
import { LumenGripVerticalIconGraphic } from './static-icons/grip-vertical.generated.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenKanbanBoardProps extends Pick<ViewProps, 'style' | 'testID' | 'nativeID' | 'accessibilityHint'> {
  label: string
  columns: readonly LumenKanbanColumnData[]
  onColumnsChange: (columns: readonly LumenKanbanColumnData[]) => void
  /** Reports a validated request after onColumnsChange, for drag and accessible controls alike. */
  onMove?: (detail: LumenKanbanMoveDetail) => void
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  loading?: boolean | undefined
  error?: string | null | undefined
  loadingLabel?: string | undefined
  emptyLabel?: string | undefined
  invalidLabel?: string | undefined
  renderCard?: ((card: LumenKanbanCard) => ReactNode) | undefined
  formatMove?: ((card: string, column: string, position: number) => string) | undefined
  formatDrag?: ((card: string) => string) | undefined
}

interface BoardBounds {
  x: number
  y: number
  width: number
  height: number
}

interface BoardLayout {
  columns: Map<string, BoardBounds>
  cards: Map<string, BoardBounds>
  measures: Map<string, () => void>
}

const defaultMove = (card: string, column: string, position: number): string =>
  `Move ${card} to ${column}, position ${position}`
const defaultDrag = (card: string): string => `Hold to drag ${card}`

const contains = (bounds: BoardBounds, x: number, y: number): boolean => {
  const horizontal = x >= bounds.x && x <= bounds.x + bounds.width
  const vertical = y >= bounds.y && y <= bounds.y + bounds.height

  return horizontal && vertical
}

const measure = (view: ComponentRef<typeof View> | null, map: Map<string, BoardBounds>, id: string): void => {
  view?.measureInWindow((x, y, width, height) => map.set(id, { x, y, width, height }))
}

const refresh = (layout: BoardLayout): void => {
  for (const update of layout.measures.values()) update()
}

const register = (
  view: ComponentRef<typeof View> | null,
  layout: BoardLayout,
  kind: 'cards' | 'columns',
  id: string
): void => {
  if (view === null) return

  const update = (): void => {
    measure(view, layout[kind], id)
  }

  layout.measures.set(`${kind}:${id}`, update)

  update()
}

const statusLabel = (props: LumenKanbanBoardProps, valid: boolean): string | null => {
  if (props.loading) return props.loadingLabel ?? 'Loading'

  if (props.error !== undefined && props.error !== null) return props.error

  if (!valid) return props.invalidLabel ?? 'Invalid board data'

  if (props.columns.length === 0) return props.emptyLabel ?? 'No cards'

  return null
}

// Web `.ui-kanban` spaces columns 14pt apart.
const boardColumnGap = 14

interface MoveDirection {
  columns: readonly LumenKanbanColumnData[]
  fromColumn: string
  fromIndex: number
  position: number
  toColumn: string
}

/**
 * Reorders within a column point up or down; moves to another column point toward it, mirrored in
 * right-to-left layouts.
 */
const moveIcon = ({ columns, fromColumn, fromIndex, position, toColumn }: MoveDirection): LumenIconGraphic => {
  if (toColumn === fromColumn) return position < fromIndex ? LumenArrowUpIconGraphic : LumenArrowDownIconGraphic

  const forward =
    columns.findIndex(candidate => candidate.id === toColumn) >
    columns.findIndex(candidate => candidate.id === fromColumn)

  // react-native-web leaves `isRTL` undefined, so branch on its truthiness instead of comparing.
  const pointsRight = I18nManager.isRTL ? !forward : forward

  return pointsRight ? LumenArrowRightIconGraphic : LumenArrowLeftIconGraphic
}

const BoardCard = ({
  card,
  column,
  index,
  props,
  model,
  layout,
  blocked
}: {
  card: LumenKanbanCard
  column: LumenKanbanColumnData
  index: number
  props: LumenKanbanBoardProps
  model: LumenKanbanModel
  layout: BoardLayout
  blocked: boolean
}): ReactElement => {
  const theme = useLumenTheme()
  const chrome = resolveLumenKanbanCardChrome(theme)
  const ref = useRef<ComponentRef<typeof View>>(null)
  const [dragActive, setDragActive] = useState(false)
  const movable = !blocked && !card.disabled && !column.disabled
  const formatMove = props.formatMove ?? defaultMove

  const responder = PanResponder.create({
    onMoveShouldSetPanResponder: () => dragActive && movable,
    onPanResponderRelease: (_event, gesture) => {
      setDragActive(false)

      if (!movable) return

      const target = props.columns.find(candidate => {
        const bounds = layout.columns.get(candidate.id)

        return bounds !== undefined && contains(bounds, gesture.moveX, gesture.moveY)
      })

      if (!target) return

      const remaining = target.cards.filter(candidate => candidate.id !== card.id)

      const before = remaining.findIndex(candidate => {
        const bounds = layout.cards.get(candidate.id)

        return bounds !== undefined && gesture.moveY < bounds.y + bounds.height / 2
      })

      const next = model.movingWithDetail(card.id, target.id, before < 0 ? remaining.length : before, 'pointer')

      if (next !== null) {
        props.onColumnsChange(next.columns)
        props.onMove?.(next.detail)
      }
    },
    onPanResponderTerminate: () => {
      setDragActive(false)
    }
  })

  const actions = props.columns.flatMap(target => {
    const positions =
      target.id === column.id
        ? [index - 1, index + 1].filter(position => position >= 0 && position < column.cards.length)
        : [target.cards.length]

    return positions.map(position => ({ target, position }))
  })

  return (
    <View
      ref={ref}
      onLayout={() => {
        register(ref.current, layout, 'cards', card.id)
      }}
      style={{ opacity: dragActive ? 0.65 : 1 }}
      {...responder.panHandlers}
    >
      <LumenCard padding="none" style={chrome.card}>
        <View style={chrome.header}>
          <View style={{ flex: 1, minWidth: 0 }}>
            {props.renderCard ? (
              props.renderCard(card)
            ) : (
              <View style={{ gap: theme.spacing.xs }}>
                <LumenText style={chrome.title}>{card.label}</LumenText>
                {card.meta ? <LumenText style={chrome.meta}>{card.meta}</LumenText> : null}
              </View>
            )}
          </View>
          <View style={chrome.grip}>
            <LumenGhostIconButton
              accessibilityLabel={(props.formatDrag ?? defaultDrag)(card.label)}
              disabled={!movable}
              icon={LumenGripVerticalIconGraphic}
              onLongPress={() => {
                refresh(layout)

                setDragActive(true)
              }}
              onPressOut={() => {
                setDragActive(false)
              }}
            />
          </View>
        </View>
        {card.tag && !props.renderCard ? <LumenBadge style={chrome.tag}>{card.tag}</LumenBadge> : null}
        {actions.length > 0 ? (
          <View style={chrome.controls}>
            {actions.map(({ target, position }) => {
              const next = model.movingWithDetail(card.id, target.id, position, 'keyboard')
              const actionLabel = formatMove(card.label, target.label, position + 1)

              return (
                <LumenGhostIconButton
                  key={`${target.id}:${position}`}
                  accessibilityLabel={actionLabel}
                  disabled={blocked || next === null}
                  icon={moveIcon({
                    columns: props.columns,
                    fromColumn: column.id,
                    fromIndex: index,
                    position,
                    toColumn: target.id
                  })}
                  onPress={() => {
                    if (!blocked && next !== null) {
                      props.onColumnsChange(next.columns)
                      props.onMove?.(next.detail)
                    }
                  }}
                />
              )
            })}
          </View>
        ) : null}
      </LumenCard>
    </View>
  )
}

const BoardColumn = ({
  column,
  props,
  model,
  layout,
  blocked
}: {
  column: LumenKanbanColumnData
  props: LumenKanbanBoardProps
  model: LumenKanbanModel
  layout: BoardLayout
  blocked: boolean
}): ReactElement => {
  const theme = useLumenTheme()
  const chrome = resolveLumenKanbanColumnChrome(theme)
  const ref = useRef<ComponentRef<typeof View>>(null)

  return (
    <View
      ref={ref}
      onLayout={() => {
        register(ref.current, layout, 'columns', column.id)
      }}
      style={[chrome.column, { minHeight: 88, width: 272 }]}
    >
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.xs,
          paddingHorizontal: theme.spacing.xs
        }}
      >
        <LumenText accessibilityRole="header" style={chrome.heading}>
          {column.label}
        </LumenText>
        {/* The count repeats the cards that follow, so it stays out of the accessibility tree. */}
        <LumenCountPill decorative>{String(column.cards.length)}</LumenCountPill>
      </View>
      {column.cards.length === 0 ? <LumenText style={chrome.empty}>{props.emptyLabel ?? 'No cards'}</LumenText> : null}
      {column.cards.map((card, index) => (
        <BoardCard
          key={card.id}
          card={card}
          column={column}
          index={index}
          props={props}
          model={model}
          layout={layout}
          blocked={blocked}
        />
      ))}
    </View>
  )
}

export const LumenKanbanBoard = (props: LumenKanbanBoardProps): ReactElement => {
  const theme = useLumenTheme()
  const [layout] = useState<BoardLayout>(() => ({ columns: new Map(), cards: new Map(), measures: new Map() }))
  const model = new LumenKanbanModel(props.columns)
  const hasError = props.error !== null && props.error !== undefined
  const blocked = (props.disabled ?? false) || (props.readOnly ?? false) || (props.loading ?? false) || hasError
  const status = statusLabel(props, model.valid)

  return (
    <View
      testID={props.testID}
      nativeID={props.nativeID}
      accessibilityLabel={props.label}
      accessibilityHint={props.accessibilityHint}
      style={[{ gap: theme.spacing.md }, props.style]}
    >
      <LumenText
        accessibilityRole="header"
        style={{ fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'] }}
      >
        {props.label}
      </LumenText>
      {status === null ? (
        <ScrollView
          horizontal
          accessibilityLabel={props.label}
          contentContainerStyle={{ gap: boardColumnGap }}
          onScroll={() => {
            refresh(layout)
          }}
          scrollEventThrottle={16}
        >
          {props.columns.map(column => (
            <BoardColumn
              key={column.id}
              column={column}
              props={props}
              model={model}
              layout={layout}
              blocked={blocked}
            />
          ))}
        </ScrollView>
      ) : (
        <LumenText accessibilityLiveRegion="polite">{status}</LumenText>
      )}
    </View>
  )
}
