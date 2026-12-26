import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type HostInstance,
  Platform,
  Pressable,
  View,
  type ViewProps
} from 'react-native'

import { LumenControlContentContext, useLumenControlContentColor } from './control-content-context.js'
import { assertLumenUniqueValues } from './everyday-recipes.js'
import { LumenExpandableContent } from './expandable-content.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenText } from './primitives.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenRotatingGlyph } from './rotating-glyph.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenMinusIconGraphic } from './static-icons/minus.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenAccordionItem {
  value: string
  title: string
  description?: string
  disabled?: boolean
}
export interface LumenAccordionProps extends Omit<ViewProps, 'children'> {
  items: readonly LumenAccordionItem[]
  renderContent: (item: LumenAccordionItem) => ReactNode
  type?: 'single' | 'multiple'
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  variant?: 'default' | 'flush' | 'hairline'
  icon?: 'chevron' | 'plus' | 'none'
}
export const LumenAccordion = ({
  items,
  renderContent,
  type = 'multiple',
  value,
  defaultValue = [],
  onValueChange,
  variant = 'default',
  icon = 'chevron',
  style,
  ...props
}: LumenAccordionProps): ReactElement => {
  const theme = useLumenTheme()
  assertLumenUniqueValues(items, 'LumenAccordion')
  const [internal, setInternal] = useState<readonly string[]>(defaultValue)
  const requested = value ?? internal
  const known = items.filter(item => requested.includes(item.value)).map(item => item.value)
  const selected = type === 'single' ? known.slice(0, 1) : requested
  // Web disclosure inset per variant (accordion.css --ui-disclosure-inset): card 16, flush 4, hairline 0.
  const inset = { default: 16, flush: 4, hairline: 0 }[variant]
  return (
    <View {...props} style={[{ gap: variant === 'default' ? 12 : 0 }, style]}>
      {items.map((item, index) => {
        const expanded = selected.includes(item.value)
        const expandedBackground = expanded ? theme.colors.surfaceStrong : theme.colors.surfaceMuted
        return (
          <View
            key={item.value}
            style={{
              borderColor: resolveLumenCardBorderColor(theme),
              borderWidth: variant === 'default' ? resolveLumenBorderWidth(theme) : 0,
              borderTopWidth: variant === 'default' || index === 0 ? resolveLumenBorderWidth(theme) : 0,
              borderBottomWidth: resolveLumenBorderWidth(theme),
              borderRadius: variant === 'default' ? theme.radii.lg : 0,
              backgroundColor: variant === 'default' ? theme.colors.surface : 'transparent'
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.title}
              accessibilityHint={item.description}
              accessibilityState={{ expanded, disabled: item.disabled === true }}
              aria-expanded={expanded}
              aria-disabled={item.disabled === true}
              disabled={item.disabled}
              onPress={() => {
                if (item.disabled) return
                let next = type === 'single' ? [item.value] : [...selected, item.value]
                if (expanded) next = selected.filter(entry => entry !== item.value)
                if (value === undefined) setInternal(next)
                onValueChange?.(next)
              }}
              style={{
                minHeight: variant === 'flush' ? 64 : 56,
                paddingVertical: 16,
                paddingHorizontal: inset,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                opacity: item.disabled ? 0.6 : 1
              }}
            >
              {({ pressed }) => (
                <>
                  {variant === 'flush' ? (
                    // Reserve the marker's space so the title stays still in both writing directions.
                    <View
                      accessible={false}
                      style={{
                        width: 3,
                        height: 20,
                        borderRadius: 2,
                        backgroundColor: expanded ? theme.colors.brand : 'transparent'
                      }}
                    />
                  ) : null}
                  <View style={{ flex: 1, gap: 4 }}>
                    <LumenText
                      style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: variant === 'hairline' && pressed ? theme.colors.brand : theme.colors.ink
                      }}
                    >
                      {item.title}
                    </LumenText>
                    {item.description ? <LumenText tone="soft">{item.description}</LumenText> : null}
                  </View>
                  {icon === 'none' ? null : (
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 16,
                        backgroundColor: variant === 'default' ? expandedBackground : 'transparent'
                      }}
                    >
                      {icon === 'chevron' ? (
                        <LumenRotatingGlyph
                          icon={LumenChevronDownIconGraphic}
                          color={expanded || pressed ? theme.colors.ink : theme.colors.inkMuted}
                          degrees={expanded ? 180 : 0}
                          size={16}
                        />
                      ) : (
                        // Fold the vertical stroke onto the horizontal one as the panel opens.
                        <>
                          <LumenGlyphIcon
                            icon={LumenMinusIconGraphic}
                            color={theme.colors.inkMuted}
                            size={16}
                            style={{ position: 'absolute' }}
                          />
                          <LumenRotatingGlyph
                            icon={LumenMinusIconGraphic}
                            color={theme.colors.inkMuted}
                            degrees={expanded ? 0 : 90}
                            size={16}
                          />
                        </>
                      )}
                    </View>
                  )}
                </>
              )}
            </Pressable>
            <LumenExpandableContent
              expanded={expanded}
              contentContainerStyle={{ paddingHorizontal: inset, paddingBottom: 16 }}
            >
              {() => {
                const content = renderContent(item)

                return (
                  <LumenControlContentContext value={theme.colors.inkSoft}>
                    {typeof content === 'string' || typeof content === 'number' ? (
                      <LumenText tone="soft">{content}</LumenText>
                    ) : (
                      content
                    )}
                  </LumenControlContentContext>
                )
              }}
            </LumenExpandableContent>
          </View>
        )
      })}
    </View>
  )
}

export interface LumenTag {
  value: string
  label: string
  removable?: boolean
  disabled?: boolean
}
export interface LumenTagGroupProps extends Omit<ViewProps, 'children'> {
  label: string
  tags: readonly LumenTag[]
  onRemove?: (value: string) => void
  removeLabel?: (label: string) => string
}

const focusNative = (target: HostInstance | undefined | null): void => {
  if (!target) return
  target.focus()
  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
}

export const LumenTagGroup = ({
  label,
  tags,
  onRemove,
  removeLabel = name => `Remove ${name}`,
  style,
  ...props
}: LumenTagGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const controls = useRef(new Map<string, HostInstance>())
  const group = useRef<HostInstance>(null)
  const pending = useRef<{ value: string; neighbors: string[] } | null>(null)
  assertLumenUniqueValues(tags, 'LumenTagGroup')
  useEffect(() => {
    const removed = pending.current
    if (!removed || tags.some(tag => tag.value === removed.value)) return
    pending.current = null
    const eligible = tags.filter(tag => !tag.disabled && tag.removable !== false && onRemove)
    const values = new Set(eligible.map(tag => tag.value))
    const next = removed.neighbors.find(value => values.has(value))
    focusNative(next ? controls.current.get(next) : group.current)
  }, [tags, onRemove])
  const hasRemoveControl = tags.some(tag => onRemove && tag.removable !== false && !tag.disabled)
  return (
    <View
      {...props}
      ref={group}
      accessibilityRole="list"
      accessibilityLabel={label}
      tabIndex={-1}
      accessible={!hasRemoveControl}
      accessibilityValue={hasRemoveControl ? undefined : { text: tags.map(tag => tag.label).join(', ') }}
      style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}
    >
      {tags.map(tag => (
        <View
          key={tag.value}
          role="listitem"
          style={{
            minHeight: Platform.OS === 'android' ? 48 : 44,
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: 9,
            paddingRight: onRemove && tag.removable !== false ? 0 : 9,
            opacity: tag.disabled ? 0.6 : 1
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: Platform.OS === 'android' ? 10 : 8,
              bottom: Platform.OS === 'android' ? 10 : 8,
              borderRadius: theme.radii.sm,
              borderWidth: resolveLumenBorderWidth(theme),
              borderColor: theme.colors.line,
              backgroundColor: theme.colors.brandSoft
            }}
          />
          <LumenText style={{ fontSize: 13, fontWeight: '600' }}>{tag.label}</LumenText>
          {onRemove && tag.removable !== false ? (
            <Pressable
              ref={instance => {
                if (instance) controls.current.set(tag.value, instance)
                else controls.current.delete(tag.value)
              }}
              accessibilityRole="button"
              accessibilityLabel={removeLabel(tag.label)}
              accessibilityState={{ disabled: tag.disabled === true }}
              disabled={tag.disabled}
              onPress={() => {
                if (tag.disabled) return
                const eligible = tags
                  .filter(entry => entry.removable !== false && !entry.disabled)
                  .map(entry => entry.value)
                const index = eligible.indexOf(tag.value)
                pending.current = {
                  value: tag.value,
                  neighbors: [...eligible.slice(index + 1), ...eligible.slice(0, index).reverse()]
                }
                onRemove(tag.value)
              }}
              style={{
                width: Platform.OS === 'android' ? 48 : 44,
                height: Platform.OS === 'android' ? 48 : 44,
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <View
                pointerEvents="none"
                style={{
                  width: 18,
                  height: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 9,
                  backgroundColor: theme.colors.surfaceStrong
                }}
              >
                <LumenGlyphIcon icon={LumenXIconGraphic} size={12} color={theme.colors.inkSoft} />
              </View>
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  )
}

export interface LumenDescriptionItem {
  /** Stable item identity. Defaults to the label; provide an ID for repeated or changing labels. */
  id?: string
  label: string
  value: ReactNode
}
export interface LumenDescriptionsProps extends Omit<ViewProps, 'children'> {
  items: readonly LumenDescriptionItem[]
  columns?: number
  label?: string
}
export const LumenDescriptions = ({
  items,
  columns = 1,
  label,
  style,
  ...props
}: LumenDescriptionsProps): ReactElement => {
  const theme = useLumenTheme()
  assertLumenUniqueValues(
    items.map(item => ({ value: item.id ?? item.label })),
    'LumenDescriptions'
  )
  const count = Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 1
  return (
    <View
      {...props}
      accessibilityLabel={label}
      style={[
        {
          flexDirection: 'row',
          flexWrap: 'wrap',
          overflow: 'hidden',
          borderRadius: 8,
          borderWidth: resolveLumenBorderWidth(theme),
          borderColor: resolveLumenCardBorderColor(theme)
        },
        style
      ]}
    >
      {items.map((item, index) => (
        <View
          key={item.id ?? item.label}
          accessible
          style={{
            width: `${100 / count}%`,
            paddingVertical: 12,
            paddingHorizontal: 16,
            gap: 4,
            backgroundColor: theme.colors.surface,
            borderColor: resolveLumenCardBorderColor(theme),
            borderRightWidth: (index + 1) % count === 0 ? 0 : resolveLumenBorderWidth(theme),
            borderTopWidth: index < count ? 0 : resolveLumenBorderWidth(theme)
          }}
        >
          <LumenText tone="soft" style={{ fontSize: 13 }}>
            {item.label}
          </LumenText>
          {typeof item.value === 'string' || typeof item.value === 'number' ? (
            <LumenText style={{ fontSize: 14 }}>{item.value}</LumenText>
          ) : (
            item.value
          )}
        </View>
      ))}
    </View>
  )
}

export type LumenStatusDotTone = 'current' | 'neutral' | 'brand' | 'success' | 'warning' | 'danger'
export interface LumenStatusDotProps extends Omit<ViewProps, 'children'> {
  tone?: LumenStatusDotTone
  pulse?: boolean
  label?: string
}
export const LumenStatusDot = ({
  tone = 'current',
  pulse = false,
  label,
  style,
  ...props
}: LumenStatusDotProps): ReactElement => {
  const theme = useLumenTheme()
  const contentColor = useLumenControlContentColor()
  const reduced = useLumenReducedMotion()
  const [progress] = useState(() => new Animated.Value(0))
  const colors = {
    current: contentColor ?? theme.colors.ink,
    neutral: theme.colors.inkMuted,
    brand: theme.colors.brand,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger
  }
  const color = colors[tone]
  const name = label?.trim()
  useEffect(() => {
    progress.setValue(0)
    if (!pulse || reduced) return
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1600,
        easing: Easing.bezier(0, 0, 0.2, 1),
        useNativeDriver: Platform.OS !== 'web'
      })
    )
    animation.start()
    return () => {
      animation.stop()
    }
  }, [progress, pulse, reduced])
  return (
    <View
      {...props}
      accessible={Boolean(name)}
      accessibilityRole={name ? 'image' : undefined}
      accessibilityLabel={name}
      accessibilityElementsHidden={!name}
      importantForAccessibility={name ? 'yes' : 'no-hide-descendants'}
      aria-hidden={!name}
      style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }, style]}
    >
      {pulse && !reduced ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: color,
            opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
            transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }]
          }}
        />
      ) : null}
    </View>
  )
}
