import type { ReactElement } from 'react'
import { ScrollView, type TextStyle, View, type ViewProps } from 'react-native'

import { LumenStaticIconButton } from './icon-primitives.js'
import { LumenText } from './primitives.js'
import { resolveLumenBorderWidth, resolveLumenShadowStyle } from './recipes.js'
import { LumenCheckbox } from './selection-components.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronUpIconGraphic } from './static-icons/chevron-up.generated.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import {
  type LumenTransferItem,
  type LumenTransferSide,
  type LumenTransferValue,
  lumenTransferLists,
  moveLumenTransferItems,
  toggleLumenTransferItem
} from './transfer-recipes.js'

export interface LumenTransferProps extends Pick<ViewProps, 'style' | 'testID'> {
  label: string
  items: readonly LumenTransferItem[]
  value: LumenTransferValue
  onValueChange: (value: LumenTransferValue) => void
  disabled?: boolean
  readOnly?: boolean
  loading?: boolean
  error?: string | null
  sourceTitle?: string
  targetTitle?: string
  moveToTargetLabel?: string
  moveToSourceLabel?: string
  emptyLabel?: string
  loadingLabel?: string
  invalidLabel?: string
  formatCount?: (count: number) => string
}

// Web `.ui-transfer__title` and `.ui-transfer__empty` set 13pt text between the 12pt and 14pt steps.
const transferSmallText = { fontSize: 13, lineHeight: 16 } as const

const transferStatus = (props: LumenTransferProps, invalid: boolean): string | null => {
  if (props.error != null) return props.error

  if (props.loading) return props.loadingLabel ?? 'Loading'

  if (invalid) return props.invalidLabel ?? 'Invalid transfer'

  return null
}

const transferRowColor = (theme: LumenTheme, checked: boolean, pressed: boolean): string => {
  if (checked) return theme.colors.brandSoft

  return pressed ? theme.colors.surfaceMuted : 'transparent'
}

interface TransferPanelProps {
  title: string
  items: readonly LumenTransferItem[]
  value: LumenTransferValue
  locked: boolean
  emptyLabel: string
  formatCount: (count: number) => string
  onCheck: (item: LumenTransferItem, checked: boolean) => void
}

/** One frame per list, as on web: a quiet header (title and count) over a hairline, then flat rows. */
const TransferPanel = (props: TransferPanelProps): ReactElement => {
  const { title, items, value, locked, emptyLabel, formatCount, onCheck } = props
  const theme = useLumenTheme()
  const checks = new Set(value.checkedIds)
  const borderWidth = resolveLumenBorderWidth(theme)

  return (
    <View
      accessibilityLabel={title}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.md,
          borderWidth,
          overflow: 'hidden'
        },
        resolveLumenShadowStyle(theme, 'sm')
      ]}
    >
      <View
        style={{
          alignItems: 'center',
          borderBottomColor: theme.colors.line,
          borderBottomWidth: borderWidth,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          paddingBottom: 10,
          paddingHorizontal: 14,
          paddingTop: theme.spacing.md
        }}
      >
        <LumenText
          accessibilityRole="header"
          tone="soft"
          style={[
            transferSmallText,
            { flex: 1, fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'] }
          ]}
        >
          {title}
        </LumenText>
        <LumenText
          tone="muted"
          variant="caption"
          style={{
            fontVariant: ['tabular-nums'],
            fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight']
          }}
        >
          {formatCount(items.length)}
        </LumenText>
      </View>
      {items.length === 0 ? (
        <LumenText tone="muted" style={[transferSmallText, { padding: theme.spacing.lg, textAlign: 'center' }]}>
          {emptyLabel}
        </LumenText>
      ) : (
        <ScrollView style={{ maxHeight: 240 }} contentContainerStyle={{ padding: 6 }} nestedScrollEnabled>
          {items.map(item => {
            const checked = checks.has(item.id)

            return (
              <LumenCheckbox
                key={item.id}
                label={item.label || item.id}
                description={item.detail ?? ''}
                accessibilityLabel={[item.label || item.id, item.detail].filter(Boolean).join(', ')}
                checked={checked}
                disabled={locked || item.disabled === true}
                style={({ pressed }) => ({
                  backgroundColor: transferRowColor(theme, checked, pressed),
                  borderRadius: theme.radii.sm,
                  minHeight: 44,
                  paddingHorizontal: theme.spacing.sm
                })}
                onCheckedChange={next => {
                  if (!locked && !item.disabled) onCheck(item, next)
                }}
              />
            )
          })}
        </ScrollView>
      )}
    </View>
  )
}

export const LumenTransfer = (input: LumenTransferProps): ReactElement => {
  const props = {
    sourceTitle: 'Available',
    targetTitle: 'Selected',
    moveToTargetLabel: 'Move to selected',
    moveToSourceLabel: 'Move to available',
    emptyLabel: 'No items',
    formatCount: String,
    ...input
  }

  const theme = useLumenTheme()
  const lists = lumenTransferLists(props.items, props.value)
  const status = transferStatus(props, lists === null)
  const locked = props.disabled === true || props.readOnly === true || status !== null

  const move = (to: LumenTransferSide): void => {
    if (locked) return

    const next = moveLumenTransferItems(props.items, props.value, to)

    if (next) props.onValueChange(next)
  }

  const check = (item: LumenTransferItem, checked: boolean): void => {
    if (locked) return

    const next = toggleLumenTransferItem(props.items, props.value, item.id, checked)

    if (next) props.onValueChange(next)
  }

  const panel = (side: LumenTransferSide): ReactElement => (
    <TransferPanel
      title={side === 'source' ? props.sourceTitle : props.targetTitle}
      items={(side === 'source' ? lists?.source : lists?.target) ?? []}
      value={props.value}
      locked={locked}
      emptyLabel={props.emptyLabel}
      formatCount={props.formatCount}
      onCheck={check}
    />
  )

  // The panels stack vertically, source above target, so the move actions point down and up between them.
  const actions = [
    { to: 'target', label: props.moveToTargetLabel, icon: LumenChevronDownIconGraphic },
    { to: 'source', label: props.moveToSourceLabel, icon: LumenChevronUpIconGraphic }
  ] as const

  return (
    <View style={[{ gap: theme.spacing.sm }, props.style]} testID={props.testID} accessibilityLabel={props.label}>
      <LumenText accessibilityRole="header" variant="label">
        {props.label}
      </LumenText>
      {status === null ? (
        <View style={{ gap: theme.spacing.sm }}>
          {panel('source')}
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm, justifyContent: 'center' }}>
            {actions.map(action => (
              <LumenStaticIconButton
                key={action.to}
                icon={action.icon}
                intent="outline"
                label={action.label}
                disabled={locked || moveLumenTransferItems(props.items, props.value, action.to) === null}
                onPress={() => {
                  move(action.to)
                }}
              />
            ))}
          </View>
          {panel('target')}
        </View>
      ) : (
        <LumenText accessibilityLiveRegion="polite">{status}</LumenText>
      )}
    </View>
  )
}
