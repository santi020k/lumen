import { type ReactElement, useCallback, useEffect, useRef } from 'react'
import { FlatList, type ListRenderItem, type TextStyle } from 'react-native'

import type { LumenCommandItem } from './command-recipes.js'
import { LumenButton, LumenText } from './foundation-primitives.js'
import { useLumenTheme } from './theme-context.js'

const resultLabel = (item: LumenCommandItem): string => item.label.trim() || item.id

const SearchDialogResultRow = ({
  item,
  onSelect
}: {
  item: LumenCommandItem
  onSelect: (item: LumenCommandItem) => void
}): ReactElement => {
  const theme = useLumenTheme()
  const label = resultLabel(item)
  const detail = item.detail?.trim()

  return (
    <LumenButton
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      disabled={item.disabled === true}
      intent="quiet"
      onPress={() => {
        if (item.disabled !== true) onSelect(item)
      }}
      // Rows read as list entries: start-aligned, wrapping to the row width at large text sizes.
      style={{
        alignItems: 'stretch',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingVertical: theme.spacing.sm
      }}
    >
      {detail ? (
        <>
          {label}
          {'\n'}
          <LumenText
            style={{ fontWeight: String(theme.fontWeights.regular) as TextStyle['fontWeight'] }}
            tone="soft"
            variant="caption"
          >
            {detail}
          </LumenText>
        </>
      ) : (
        label
      )}
    </LumenButton>
  )
}

export interface SearchDialogResultListProps {
  /** Names the list for assistive technology. */
  accessibilityLabel: string
  /** Rendered above the rows inside the list, so the list stays the only vertical scroller. */
  header?: ReactElement | null
  items: readonly LumenCommandItem[]
  onSelect: (item: LumenCommandItem) => void
  /** The list scrolls back to its first row whenever the query changes. */
  query: string
}

const keyExtractor = (item: LumenCommandItem): string => item.id

/**
 * A virtualized list that renders matches in the provider's ranked order. It is the dialog's only
 * vertical scroll view, so it never nests inside another one, and it keeps taps working while the
 * software keyboard is open.
 */
export const SearchDialogResultList = ({
  accessibilityLabel,
  header = null,
  items,
  onSelect,
  query
}: SearchDialogResultListProps): ReactElement => {
  const theme = useLumenTheme()
  const list = useRef<FlatList<LumenCommandItem>>(null)
  const previousQuery = useRef(query)

  useEffect(() => {
    if (previousQuery.current === query) return

    previousQuery.current = query

    list.current?.scrollToOffset({ animated: false, offset: 0 })
  }, [query])

  const renderItem = useCallback<ListRenderItem<LumenCommandItem>>(
    ({ item }) => <SearchDialogResultRow item={item} onSelect={onSelect} />,
    [onSelect]
  )

  return (
    <FlatList
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="list"
      contentContainerStyle={{ gap: theme.spacing.xs }}
      data={items}
      initialNumToRender={12}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      keyExtractor={keyExtractor}
      ListHeaderComponent={header ?? undefined}
      maxToRenderPerBatch={12}
      ref={list}
      // Clipping detached rows hides them from screen readers on Android.
      removeClippedSubviews={false}
      renderItem={renderItem}
      style={{ flexGrow: 0, flexShrink: 1, minHeight: 0 }}
      windowSize={9}
    />
  )
}
