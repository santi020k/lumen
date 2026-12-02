import type { ReactElement } from 'react'
import { I18nManager, Platform, Pressable, ScrollView, Text, type TextStyle, View, type ViewProps } from 'react-native'

import { LumenGlyphIcon } from './glyph-icon.js'
import { resolveLumenFontFamilyStyle } from './recipes.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { useLumenTheme } from './theme-context.js'

// Web `.ui-breadcrumb li + li::before`: a small chevron in the muted ink at 70% opacity, about 11px from each label.
const separatorSize = 10
const separatorOpacity = 0.7
const separatorMargin = 11

export interface LumenBreadcrumbItem {
  id: string
  label: string
  disabled?: boolean
}
export interface LumenBreadcrumbProps extends Omit<ViewProps, 'children'> {
  label: string
  items: readonly LumenBreadcrumbItem[]
  onNavigate: (id: string) => void
  currentLabel?: string
  disabled?: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const validBreadcrumbItem = (item: unknown): item is LumenBreadcrumbItem => {
  if (!isRecord(item) || typeof item.id !== 'string' || !item.id.trim() || typeof item.label !== 'string') return false

  return item.disabled === undefined || typeof item.disabled === 'boolean'
}

const validBreadcrumbItems = (value: unknown): value is readonly LumenBreadcrumbItem[] => {
  if (!Array.isArray(value)) return false

  const ids = new Set<string>()

  for (const item of value as readonly unknown[]) {
    if (!validBreadcrumbItem(item) || ids.has(item.id)) return false

    ids.add(item.id)
  }

  return true
}

export const LumenBreadcrumb = ({
  label,
  items,
  onNavigate,
  currentLabel = 'Current',
  disabled = false,
  style,
  ...props
}: LumenBreadcrumbProps): ReactElement => {
  const theme = useLumenTheme()
  const valid = validBreadcrumbItems(items)
  const font = resolveLumenFontFamilyStyle(theme, Platform.OS)

  const text = (current: boolean): TextStyle => ({
    color: current ? theme.colors.ink : theme.colors.inkSoft,
    fontSize: theme.fontSizes.sm,
    fontWeight: String(current ? theme.fontWeights.semibold : theme.fontWeights.medium) as TextStyle['fontWeight'],
    ...font
  })

  return (
    <View {...props} accessibilityLabel={label} style={style}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ alignItems: 'center', flexDirection: 'row' }}>
          {(valid ? items : []).map((item, index) => {
            const current = index === items.length - 1
            const locked = disabled || Boolean(item.disabled)

            return (
              <View key={item.id} style={{ alignItems: 'center', flexDirection: 'row' }}>
                {index > 0 ? (
                  <LumenGlyphIcon
                    color={theme.colors.inkMuted}
                    icon={LumenChevronRightIconGraphic}
                    size={separatorSize}
                    strokeWidth={2.5}
                    style={{
                      marginHorizontal: separatorMargin,
                      opacity: separatorOpacity,
                      // The trail reads toward the current page, so the chevron mirrors in right-to-left layouts.
                      transform: I18nManager.isRTL ? [{ scaleX: -1 }] : []
                    }}
                  />
                ) : null}
                {current ? (
                  <Text
                    accessible
                    accessibilityLabel={`${item.label}, ${currentLabel}`}
                    aria-current="page"
                    accessibilityState={{ selected: true }}
                    style={text(true)}
                  >
                    {item.label}
                  </Text>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ disabled: locked }}
                    disabled={locked}
                    onPress={() => {
                      if (!locked) onNavigate(item.id)
                    }}
                    // Labels keep their web spacing; the 44pt minimum keeps the touch target.
                    style={{
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: 44,
                      minWidth: 44,
                      opacity: locked ? 0.52 : 1
                    }}
                  >
                    <Text style={text(false)}>{item.label}</Text>
                  </Pressable>
                )}
              </View>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )
}
