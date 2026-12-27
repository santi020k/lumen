import type { ReactElement } from 'react'
import {
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  type TextInputKeyPressEvent,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewProps
} from 'react-native'

import { LumenAiLiveRegion } from './ai-shared.js'
import {
  resolveLumenCommandListMaxHeight,
  useLumenCommandAnnouncement,
  useLumenCommandScroll
} from './command-hooks.js'
import {
  type LumenCommandGroup,
  type LumenCommandItem,
  type LumenCommandNavigation,
  lumenCommandGroups,
  moveLumenCommandActive,
  resolveLumenCommandActive
} from './command-recipes.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import { LumenButton, LumenText, LumenTextField } from './primitives.js'
import { resolveLumenBorderWidth, resolveLumenButtonOpacity, resolveLumenShadowStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronUpIconGraphic } from './static-icons/chevron-up.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenCommandProps extends Pick<ViewProps, 'style' | 'testID'> {
  label: string
  groups: readonly LumenCommandGroup[]
  open: boolean
  onOpenChange: (open: boolean) => void
  query: string
  onQueryChange: (query: string) => void
  activeId: string | null
  onActiveIdChange: (id: string) => void
  onSelect: (item: LumenCommandItem) => void
  disabled?: boolean
  readOnly?: boolean
  autoFocus?: boolean
  loading?: boolean
  error?: string | null
  searchLabel?: string
  closeLabel?: string
  previousLabel?: string
  nextLabel?: string
  selectLabel?: string
  noActiveLabel?: string
  emptyLabel?: string
  loadingLabel?: string
  invalidLabel?: string
  formatCount?: (count: number) => string
  formatActive?: (item: LumenCommandItem) => string
}

// Web `.ui-command` rows: a 36pt row with 10pt inline padding and gap inside a 6pt panel inset. The
// 4pt vertical hit slop keeps the 44pt touch target without drawing a taller highlight.
const commandRow = { gap: 10, hitSlop: { bottom: 4, top: 4 }, inset: 6, minHeight: 36, paddingHorizontal: 10 } as const

const commandStatus = (props: LumenCommandProps, invalid: boolean): string | null => {
  if (props.error != null) return props.error

  if (props.loading) return props.loadingLabel ?? 'Loading'

  if (invalid) return props.invalidLabel ?? 'Invalid commands'

  return null
}

const keyboardNavigation = (key: string): LumenCommandNavigation | null => {
  if (key === 'ArrowDown') return 'next'

  if (key === 'ArrowUp') return 'previous'

  if (key === 'Home') return 'first'

  if (key === 'End') return 'last'

  return null
}

const defaultActive = (item: LumenCommandItem): string => item.label || item.id

const commandLocked = (props: LumenCommandProps, status: string | null): boolean => {
  const interaction = props.disabled === true || props.readOnly === true

  return interaction || status !== null || !props.open
}

const rowLabelStyle = (theme: LumenTheme): TextStyle => ({
  fontSize: theme.fontSizes.sm,
  lineHeight: (theme.fontSizes.sm * 10) / 7
})

interface CommandRowProps {
  item: LumenCommandItem
  active: boolean
  locked: boolean
  onActivate: (id: string) => void
  onSelect: (id: string) => void
  onLayout: (event: LayoutChangeEvent) => void
}

/** A quiet palette row: a neutral highlight for the active and pressed row instead of a filled button. */
const CommandRow = ({ item, active, locked, onActivate, onSelect, onLayout }: CommandRowProps): ReactElement => {
  const theme = useLumenTheme()
  const disabled = locked || item.disabled === true
  const label = item.label || item.id

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[label, item.detail, item.shortcut].filter(Boolean).join(', ')}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      hitSlop={commandRow.hitSlop}
      onLayout={onLayout}
      onFocus={() => {
        if (!locked && !item.disabled) onActivate(item.id)
      }}
      onPress={() => {
        onSelect(item.id)
      }}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: active || pressed ? theme.colors.surfaceMuted : 'transparent',
        borderRadius: theme.radii.sm,
        flexDirection: 'row',
        gap: commandRow.gap,
        minHeight: commandRow.minHeight,
        opacity: resolveLumenButtonOpacity(disabled, false),
        paddingHorizontal: commandRow.paddingHorizontal,
        paddingVertical: theme.spacing.sm
      })}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <LumenText style={rowLabelStyle(theme)}>{label}</LumenText>
        {item.detail ? (
          <LumenText tone="muted" variant="caption">
            {item.detail}
          </LumenText>
        ) : null}
      </View>
      {item.shortcut ? (
        <LumenText tone="muted" variant="caption" style={{ flexShrink: 0 }}>
          {item.shortcut}
        </LumenText>
      ) : null}
    </Pressable>
  )
}

export const LumenCommand = (input: LumenCommandProps): ReactElement | null => {
  const props = {
    autoFocus: true,
    searchLabel: 'Search commands',
    closeLabel: 'Close commands',
    previousLabel: 'Previous command',
    nextLabel: 'Next command',
    selectLabel: 'Run highlighted command',
    noActiveLabel: 'No command highlighted',
    emptyLabel: 'No matching commands',
    formatCount: String,
    formatActive: defaultActive,
    ...input
  }

  const theme = useLumenTheme()
  const groups = lumenCommandGroups(props.groups, props.query)
  const status = commandStatus(props, groups === null)
  const locked = commandLocked(props, status)
  const active = resolveLumenCommandActive(props.groups, props.query, props.activeId)
  const count = groups?.reduce((total, group) => total + group.items.length, 0) ?? 0
  const borderWidth = resolveLumenBorderWidth(theme)
  const hairline = { borderBottomColor: theme.colors.line, borderBottomWidth: borderWidth }
  const { height: windowHeight } = useWindowDimensions()
  const reducedMotion = useLumenReducedMotion()
  const listened = props.open && status === null
  const { attach, onGroupLayout, onRowLayout, onScroll, onViewportLayout } = useLumenCommandScroll(
    listened ? (active?.id ?? null) : null,
    !reducedMotion,
    commandRow.inset,
    listened ? groups : null
  )
  const countText = props.formatCount(count)
  const activeText = active ? props.formatActive(active) : props.noActiveLabel

  // One combined polite message replaces separate live regions on the count and highlight captions.
  const announcement = useLumenCommandAnnouncement(
    listened ? { active: active ? activeText : '', count: countText } : null
  )

  const navigate = (direction: LumenCommandNavigation): void => {
    if (locked) return

    const next = moveLumenCommandActive(props.groups, props.query, props.activeId, direction)

    if (next) props.onActiveIdChange(next)
  }

  const select = (id: string | null): void => {
    if (locked) return

    const item = resolveLumenCommandActive(props.groups, props.query, id)

    if (item) {
      props.onActiveIdChange(item.id)

      props.onSelect(item)
    }
  }

  const keyPress = (event: TextInputKeyPressEvent): void => {
    if (event.nativeEvent.key === 'Escape') {
      props.onOpenChange(false)

      return
    }

    const direction = keyboardNavigation(event.nativeEvent.key)

    if (direction) navigate(direction)
  }

  const activate = (id: string): void => {
    props.onActiveIdChange(id)
  }

  if (!props.open) return null

  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.lg,
          borderWidth,
          overflow: 'hidden'
        },
        resolveLumenShadowStyle(theme, 'md'),
        props.style
      ]}
      testID={props.testID}
      accessibilityLabel={props.label}
    >
      <View style={[hairline, { gap: theme.spacing.xs, paddingBottom: status === null ? theme.spacing.sm : 0 }]}>
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: theme.spacing.sm,
            paddingEnd: commandRow.inset,
            paddingStart: commandRow.inset + commandRow.paddingHorizontal
          }}
        >
          <LumenText accessibilityRole="header" variant="label" style={{ flex: 1 }}>
            {props.label}
          </LumenText>
          <LumenStaticIconButton
            icon={LumenXIconGraphic}
            label={props.closeLabel}
            size="sm"
            onPress={() => {
              props.onOpenChange(false)
            }}
          />
        </View>
        {status === null && (
          <View style={{ paddingHorizontal: commandRow.inset }}>
            <LumenTextField
              value={props.query}
              accessibilityLabel={props.searchLabel}
              placeholder={props.searchLabel}
              autoFocus={props.autoFocus && !locked}
              editable={!locked}
              returnKeyType="go"
              autoCorrect={false}
              autoCapitalize="none"
              onKeyPress={keyPress}
              onSubmitEditing={() => {
                select(props.activeId)
              }}
              onChangeText={query => {
                if (!locked) props.onQueryChange(query)
              }}
            />
          </View>
        )}
      </View>
      {status === null ? (
        <>
          <View style={{ gap: 2, padding: commandRow.inset }}>
            <View
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                gap: theme.spacing.xs,
                paddingStart: commandRow.paddingHorizontal
              }}
            >
              <View style={{ alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.sm, minWidth: 0 }}>
                <LumenText tone="muted" variant="caption" style={{ fontVariant: ['tabular-nums'] }}>
                  {countText}
                </LumenText>
                <LumenText tone="muted" variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {activeText}
                </LumenText>
                <LumenAiLiveRegion message={announcement} />
              </View>
              {(['previous', 'next'] as const).map(direction => (
                <LumenStaticIconButton
                  key={direction}
                  icon={direction === 'previous' ? LumenChevronUpIconGraphic : LumenChevronDownIconGraphic}
                  label={direction === 'previous' ? props.previousLabel : props.nextLabel}
                  size="sm"
                  disabled={
                    locked || moveLumenCommandActive(props.groups, props.query, props.activeId, direction) === null
                  }
                  onPress={() => {
                    navigate(direction)
                  }}
                />
              ))}
            </View>
            {count === 0 && (
              <LumenText
                tone="muted"
                style={[rowLabelStyle(theme), { paddingVertical: theme.spacing.lg, textAlign: 'center' }]}
              >
                {props.emptyLabel}
              </LumenText>
            )}
            <ScrollView
              ref={attach}
              style={{ maxHeight: resolveLumenCommandListMaxHeight(windowHeight) }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              scrollEventThrottle={16}
              onLayout={onViewportLayout}
              onScroll={onScroll}
            >
              {groups?.map(group => (
                <View
                  key={group.id}
                  style={{ gap: 2, paddingBottom: theme.spacing.xs }}
                  onLayout={event => {
                    onGroupLayout(group.id, event)
                  }}
                >
                  <LumenText
                    accessibilityRole="header"
                    tone="muted"
                    variant="caption"
                    style={{
                      fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight'],
                      paddingBottom: 2,
                      paddingHorizontal: commandRow.paddingHorizontal,
                      paddingTop: commandRow.inset
                    }}
                  >
                    {group.label || group.id}
                  </LumenText>
                  {group.items.map((item, index) => (
                    <CommandRow
                      key={item.id}
                      item={item}
                      active={item.id === active?.id}
                      locked={locked}
                      onActivate={activate}
                      onSelect={select}
                      onLayout={event => {
                        onRowLayout(item.id, group.id, index === 0, event)
                      }}
                    />
                  ))}
                </View>
              ))}
            </ScrollView>
          </View>
          <View
            style={{
              alignItems: 'flex-end',
              borderTopColor: theme.colors.line,
              borderTopWidth: borderWidth,
              padding: theme.spacing.xs
            }}
          >
            <LumenButton
              intent="quiet"
              accessibilityLabel={props.selectLabel}
              disabled={locked || !active}
              onPress={() => {
                select(props.activeId)
              }}
            >
              {props.selectLabel}
            </LumenButton>
          </View>
        </>
      ) : (
        <LumenText
          accessibilityLiveRegion="polite"
          tone="muted"
          style={[rowLabelStyle(theme), { padding: theme.spacing.md }]}
        >
          {status}
        </LumenText>
      )}
    </View>
  )
}
