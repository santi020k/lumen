import {
  formatLumenMediaZoom,
  type LumenMediaViewportLabels,
  lumenMediaViewportActions,
  lumenMediaViewportLabels
} from '@santi020k/lumen-core/media-viewport'
import {
  applyLumenMediaViewportAction,
  formatLumenMediaThumbnailState,
  type LumenMediaViewportValue,
  normalizeLumenMediaViewport,
  panLumenMediaViewport,
  resolveLumenMediaOrder
} from '@santi020k/lumen-core/media-workspace'
import { type ReactNode, useRef, useState } from 'react'
import {
  type GestureResponderEvent,
  Platform,
  Pressable,
  ScrollView,
  Text,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'

import { LumenButton, LumenSpinner, LumenText } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { resolveLumenFontFamilyStyle, resolveLumenShadowStyle, withLumenAlpha } from './recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenImageOffIconGraphic } from './static-icons/image-off.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

// Web photo-picker tiles (styles.css `.ui-media-thumbnail`): a 9rem tile with 4pt padding, a square
// image surface with a 1px ink hairline, an inset brand ring and check badge when selected, an order
// chip on the opposite corner and a single 13pt caption line.
const thumbnailWidth = 144
const badgeInset = 10
const badgeSize = 22
const badgeRing = 2
const checkSize = 14
const captionFontSize = 13
const captionLineHeight = 20
const stateFontSize = 12
const placeholderIconSize = 24
const mediaHairlineOpacity = 0.08
const selectionRingWidth = 2
const selectionGapOpacity = 0.85
const orderChipOpacity = 0.92
const loadingMediaOpacity = 0.55
const minimumMediaRadius = 4

const fontWeight = (weight: number): TextStyle['fontWeight'] => String(weight) as TextStyle['fontWeight']

export interface LumenMediaThumbnailProps extends Omit<ViewProps, 'children'> {
  children: ReactNode
  disabled?: boolean
  label: string
  onSelectionChange: (selected: boolean) => void
  order?: number
  selected: boolean
  state?: 'ready' | 'loading' | 'error'
  stateLabel?: string
}

/**
 * A selectable photo-picker tile. The image is the surface: selection draws an inset brand ring and a
 * check badge, the optional order sits in a chip on the opposite corner, and the caption stays on one
 * line so tiles in a strip keep equal heights. A failed preview replaces the image with a quiet
 * placeholder and its state label; a loading preview dims the image under a spinner.
 */
export const LumenMediaThumbnail = ({
  children,
  disabled,
  label,
  onSelectionChange,
  order,
  selected,
  state = 'ready',
  stateLabel,
  style,
  ...props
}: LumenMediaThumbnailProps) => {
  const theme = useLumenTheme()
  const position = resolveLumenMediaOrder(order)
  const blocked = disabled === true || state !== 'ready'
  const stateText = state === 'ready' ? undefined : formatLumenMediaThumbnailState(state, stateLabel)
  const font = resolveLumenFontFamilyStyle(theme, Platform.OS)
  // The image surface nests inside the tile's padding, so its radius is the tile radius minus that padding.
  const mediaRadius = Math.max(minimumMediaRadius, theme.radii.md - theme.spacing.xs)
  const value = [position === undefined ? undefined : String(position), stateText].filter(Boolean).join(', ')

  return (
    <View {...props} style={[{ maxWidth: '100%', width: thumbnailWidth }, style]}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ busy: state === 'loading', disabled: blocked, selected }}
        accessibilityValue={value ? { text: value } : undefined}
        disabled={blocked}
        onPress={() => {
          if (!blocked) onSelectionChange(!selected)
        }}
        style={({ pressed }) => ({
          backgroundColor: pressed && !blocked ? theme.colors.surfaceMuted : 'transparent',
          borderRadius: theme.radii.md,
          gap: 6,
          opacity: disabled === true ? lumenControlMetrics.disabledOpacity : 1,
          padding: theme.spacing.xs
        })}
      >
        <View
          style={{
            aspectRatio: 1,
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: withLumenAlpha(theme.colors.ink, mediaHairlineOpacity),
            borderRadius: mediaRadius,
            borderWidth: 1,
            overflow: 'hidden',
            width: '100%'
          }}
        >
          {state === 'error' ? (
            <View
              style={{
                alignItems: 'center',
                flex: 1,
                gap: theme.spacing.xs,
                justifyContent: 'center',
                padding: theme.spacing.sm
              }}
            >
              <LumenGlyphIcon
                color={theme.colors.inkMuted}
                icon={LumenImageOffIconGraphic}
                size={placeholderIconSize}
              />
              <Text
                numberOfLines={2}
                style={{
                  color: theme.colors.inkMuted,
                  fontSize: stateFontSize,
                  lineHeight: 16,
                  textAlign: 'center',
                  ...font
                }}
              >
                {stateText}
              </Text>
            </View>
          ) : (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ flex: 1, opacity: state === 'loading' ? loadingMediaOpacity : 1 }}
            >
              {children}
            </View>
          )}
          {state === 'loading' ? (
            <View
              style={{
                alignItems: 'center',
                bottom: 0,
                justifyContent: 'center',
                left: 0,
                position: 'absolute',
                right: 0,
                top: 0
              }}
            >
              <LumenSpinner decorative color={theme.colors.ink} size="small" />
            </View>
          ) : null}
          {selected ? (
            <View
              aria-hidden
              pointerEvents="none"
              style={{
                borderColor: theme.colors.brand,
                borderRadius: mediaRadius,
                borderWidth: selectionRingWidth,
                bottom: 0,
                left: 0,
                position: 'absolute',
                right: 0,
                top: 0
              }}
            >
              <View
                style={{
                  borderColor: withLumenAlpha(theme.colors.surface, selectionGapOpacity),
                  borderRadius: Math.max(0, mediaRadius - selectionRingWidth),
                  borderWidth: selectionRingWidth,
                  flex: 1
                }}
              />
            </View>
          ) : null}
        </View>
        <Text
          ellipsizeMode="tail"
          numberOfLines={1}
          style={{
            color: theme.colors.ink,
            fontSize: captionFontSize,
            fontWeight: fontWeight(theme.fontWeights.medium),
            lineHeight: captionLineHeight,
            paddingHorizontal: 2,
            ...font
          }}
        >
          {label}
        </Text>
        {selected ? (
          <View
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={{
              alignItems: 'center',
              backgroundColor: theme.colors.brand,
              borderColor: theme.colors.surface,
              borderRadius: theme.radii.full,
              borderWidth: badgeRing,
              height: badgeSize + badgeRing * 2,
              justifyContent: 'center',
              position: 'absolute',
              start: badgeInset - badgeRing,
              top: badgeInset - badgeRing,
              width: badgeSize + badgeRing * 2
            }}
          >
            <LumenGlyphIcon
              color={theme.colors.onBrand}
              icon={LumenCheckIconGraphic}
              size={checkSize}
              strokeWidth={3}
            />
          </View>
        ) : null}
        {position === undefined ? null : (
          <View
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={{
              alignItems: 'center',
              backgroundColor: withLumenAlpha(theme.colors.surface, orderChipOpacity),
              borderRadius: theme.radii.full,
              end: badgeInset,
              justifyContent: 'center',
              minHeight: badgeSize,
              minWidth: badgeSize,
              paddingHorizontal: 6,
              position: 'absolute',
              top: badgeInset,
              ...resolveLumenShadowStyle(theme, 'sm')
            }}
          >
            <Text
              style={{
                color: theme.colors.ink,
                fontSize: stateFontSize,
                fontVariant: ['tabular-nums'],
                fontWeight: fontWeight(theme.fontWeights.semibold),
                lineHeight: stateFontSize + 2,
                ...font
              }}
            >
              {position}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  )
}

export interface LumenMediaFilmstripProps extends ViewProps {
  label: string
  selectionLabel: string
}

/**
 * A horizontally scrolling strip of media tiles under a heading row: the collection name in semibold
 * ink and the live selection summary in muted tabular figures, like web `.ui-media-filmstrip`.
 */
export const LumenMediaFilmstrip = ({ children, label, selectionLabel, style, ...props }: LumenMediaFilmstripProps) => {
  const theme = useLumenTheme()
  const font = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View {...props} style={[{ gap: theme.spacing.sm, minWidth: 0 }, style]}>
      <View
        style={{
          alignItems: 'baseline',
          columnGap: theme.spacing.sm,
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between'
        }}
      >
        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: fontWeight(theme.fontWeights.semibold),
            ...font
          }}
        >
          {label}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.inkMuted, fontSize: captionFontSize, fontVariant: ['tabular-nums'], ...font }}
        >
          {selectionLabel}
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'flex-start', gap: theme.spacing.xs, padding: theme.spacing.xs }}
      >
        {children}
      </ScrollView>
    </View>
  )
}

export interface LumenMediaViewportProps extends ViewProps {
  disabled?: boolean
  label: string
  labels?: Partial<LumenMediaViewportLabels>
  locale?: string
  maxZoom?: number
  onValueChange: (value: LumenMediaViewportValue) => void
  ratio?: number
  value: LumenMediaViewportValue
}

const touchDistance = (event: GestureResponderEvent): number | undefined => {
  const [first, second] = event.nativeEvent.touches

  if (!first || !second) return undefined

  const distance = Math.hypot(second.pageX - first.pageX, second.pageY - first.pageY)

  return distance > 0 && Number.isFinite(distance) ? distance : undefined
}

export const LumenMediaViewport = ({
  children,
  disabled = false,
  label,
  labels,
  locale,
  maxZoom = 4,
  onValueChange,
  ratio = 16 / 9,
  style,
  value,
  ...props
}: LumenMediaViewportProps) => {
  const theme = useLumenTheme()
  const current = normalizeLumenMediaViewport(value, maxZoom)
  const copy = { ...lumenMediaViewportLabels, ...labels }
  const [size, setSize] = useState({ width: 0, height: 0 })

  const gestureRef = useRef<
    | {
        value: LumenMediaViewportValue
        x: number
        y: number
        distance: number | undefined
      }
    | undefined
  >(undefined)

  const safeRatio = Number.isFinite(ratio) && ratio >= 0.1 && ratio <= 10 ? ratio : 16 / 9

  const startGesture = (event: GestureResponderEvent) => {
    gestureRef.current = {
      value: current,
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
      distance: touchDistance(event)
    }
  }

  const moveGesture = (event: GestureResponderEvent) => {
    if (disabled) return

    const start = gestureRef.current

    if (!start) return

    const distance = touchDistance(event)

    if (distance !== undefined) {
      if (start.distance === undefined) {
        startGesture(event)

        return
      }

      onValueChange(
        normalizeLumenMediaViewport(
          {
            ...start.value,
            zoom: (start.value.zoom * distance) / start.distance
          },
          maxZoom
        )
      )

      return
    }

    if (start.distance !== undefined) {
      startGesture(event)

      return
    }

    onValueChange(
      panLumenMediaViewport(
        start.value,
        event.nativeEvent.pageX - start.x,
        event.nativeEvent.pageY - start.y,
        size.width,
        size.height,
        maxZoom
      )
    )
  }

  return (
    <View {...props} style={[{ gap: theme.spacing.sm }, style]}>
      <View
        accessibilityLabel={label}
        onLayout={event => {
          setSize(event.nativeEvent.layout)
        }}
        onMoveShouldSetResponder={event => !disabled && (current.zoom > 1 || event.nativeEvent.touches.length > 1)}
        onResponderGrant={startGesture}
        onResponderMove={moveGesture}
        onResponderRelease={() => {
          gestureRef.current = undefined
        }}
        onResponderTerminate={() => {
          gestureRef.current = undefined
        }}
        onResponderTerminationRequest={() => true}
        style={{
          width: '100%',
          aspectRatio: safeRatio,
          overflow: 'hidden',
          backgroundColor: theme.colors.surfaceMuted,
          borderRadius: theme.radii.lg
        }}
      >
        <View
          style={{
            width: '100%',
            height: '100%',
            transform: [
              { translateX: (current.x * (current.zoom - 1) * size.width) / 2 },
              { translateY: (current.y * (current.zoom - 1) * size.height) / 2 },
              { scale: current.zoom }
            ]
          }}
        >
          {children}
        </View>
      </View>
      <LumenText>{label}</LumenText>
      <LumenText accessibilityLiveRegion="polite">{formatLumenMediaZoom(current.zoom, locale)}</LumenText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {lumenMediaViewportActions.map(action => {
          const next = applyLumenMediaViewportAction(current, action, maxZoom)
          const unchanged = next.zoom === current.zoom && next.x === current.x && next.y === current.y

          return (
            <LumenButton
              key={action}
              intent="secondary"
              disabled={disabled || unchanged}
              onPress={() => {
                onValueChange(next)
              }}
            >
              {copy[action]}
            </LumenButton>
          )
        })}
      </View>
    </View>
  )
}
